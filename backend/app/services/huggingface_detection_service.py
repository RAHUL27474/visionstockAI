"""
HuggingFace Detection Service

Uses the Hugging Face Inference API (InferenceClient) for object detection.
Maps Hugging Face model labels to project-specific asset categories.

Architecture:
    detect_objects(image_paths, asset_categories) -> list[dict]
    Each result: {object_name, count, confidence, bounding_boxes, raw_detections}

    detect_for_scan(db, scan_id, project_id, image_paths) -> list[dict]
"""
import os
import time
import json
import logging
from typing import Any
from collections import Counter

from PIL import Image
import numpy as np

from app.core.config import settings
from app.services.detection_service import DetectionService
from app.models.project import Project
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

LABEL_MAPPING = {
    "dining table": "Table",
    "tv": "Monitor",
    "chair": "Chair",
    "person": "Person",
    "car": "Vehicle",
    "truck": "Vehicle",
    "bicycle": "Bicycle",
    "motorcycle": "Motorcycle",
    "bus": "Vehicle",
    "train": "Vehicle",
    "boat": "Boat",
    "airplane": "Airplane",
    "cat": "Cat",
    "dog": "Dog",
    "horse": "Horse",
    "sheep": "Sheep",
    "cow": "Cow",
    "elephant": "Elephant",
    "bear": "Bear",
    "zebra": "Zebra",
    "giraffe": "Giraffe",
    "bird": "Bird",
    "bottle": "Bottle",
    "wine glass": "Wine Glass",
    "cup": "Cup",
    "fork": "Fork",
    "knife": "Knife",
    "spoon": "Spoon",
    "bowl": "Bowl",
    "banana": "Banana",
    "apple": "Apple",
    "sandwich": "Sandwich",
    "orange": "Orange",
    "broccoli": "Broccoli",
    "carrot": "Carrot",
    "hot dog": "Hot Dog",
    "pizza": "Pizza",
    "donut": "Donut",
    "cake": "Cake",
    "couch": "Couch",
    "potted plant": "Potted Plant",
    "bed": "Bed",
    "toilet": "Toilet",
    "laptop": "Laptop",
    "mouse": "Mouse",
    "remote": "Remote",
    "keyboard": "Keyboard",
    "cell phone": "Cell Phone",
    "microwave": "Microwave",
    "oven": "Oven",
    "toaster": "Toaster",
    "sink": "Sink",
    "refrigerator": "Refrigerator",
    "book": "Book",
    "clock": "Clock",
    "vase": "Vase",
    "scissors": "Scissors",
    "teddy bear": "Teddy Bear",
    "hair drier": "Hair Drier",
    "toothbrush": "Toothbrush",
    "backpack": "Backpack",
    "umbrella": "Umbrella",
    "handbag": "Handbag",
    "tie": "Tie",
    "suitcase": "Suitcase",
    "frisbee": "Frisbee",
    "skis": "Skis",
    "snowboard": "Snowboard",
    "sports ball": "Sports Ball",
    "kite": "Kite",
    "baseball bat": "Baseball Bat",
    "baseball glove": "Baseball Glove",
    "skateboard": "Skateboard",
    "surfboard": "Surfboard",
    "tennis racket": "Tennis Racket",
    "traffic light": "Traffic Light",
    "fire hydrant": "Fire Hydrant",
    "stop sign": "Stop Sign",
    "parking meter": "Parking Meter",
    "bench": "Bench",
}

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_DIMENSION = 1280
NMS_IOU_THRESHOLD = 0.5


def _compute_iou(box1: dict[str, int], box2: dict[str, int]) -> float:
    xmin1, ymin1, xmax1, ymax1 = box1["xmin"], box1["ymin"], box1["xmax"], box1["ymax"]
    xmin2, ymin2, xmax2, ymax2 = box2["xmin"], box2["ymin"], box2["xmax"], box2["ymax"]
    inter_xmin = max(xmin1, xmin2)
    inter_ymin = max(ymin1, ymin2)
    inter_xmax = min(xmax1, xmax2)
    inter_ymax = min(ymax1, ymax2)
    if inter_xmax <= inter_xmin or inter_ymax <= inter_ymin:
        return 0.0
    inter = (inter_xmax - inter_xmin) * (inter_ymax - inter_ymin)
    area1 = (xmax1 - xmin1) * (ymax1 - ymin1)
    area2 = (xmax2 - xmin2) * (ymax2 - ymin2)
    union = area1 + area2 - inter
    return inter / union if union > 0 else 0.0


def _nms_per_label(detections: list[dict[str, Any]], iou_threshold: float = NMS_IOU_THRESHOLD) -> list[dict[str, Any]]:
    if not detections:
        return []
    by_label: dict[str, list[dict[str, Any]]] = {}
    for det in detections:
        by_label.setdefault(det["label"], []).append(det)
    kept: list[dict[str, Any]] = []
    for label_dets in by_label.values():
        label_dets.sort(key=lambda d: d["score"], reverse=True)
        for det in label_dets:
            overlaps = False
            for k in kept:
                if k["label"] == det["label"] and _compute_iou(det["bbox"], k["bbox"]) > iou_threshold:
                    overlaps = True
                    break
            if not overlaps:
                kept.append(det)
    return kept


def _get_asset_categories(db: Session, project_id: int) -> list[str]:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        return []
    try:
        if project.asset_categories:
            return json.loads(project.asset_categories)
    except (json.JSONDecodeError, TypeError):
        pass
    return []


def _map_label(hf_label: str, asset_categories: list[str]) -> str | None:
    normalized = hf_label.lower().strip()
    mapped = LABEL_MAPPING.get(normalized)
    if mapped:
        for cat in asset_categories:
            if cat.lower() == mapped.lower():
                return cat
    for cat in asset_categories:
        if cat.lower() == normalized:
            return cat
    return None


def _validate_image(path: str) -> tuple[bool, str]:
    ext = os.path.splitext(path)[1].lower()
    if ext not in SUPPORTED_EXTENSIONS:
        return False, f"Unsupported format: {ext}"

    try:
        if os.path.getsize(path) == 0:
            return False, "Empty file"
        with Image.open(path) as img:
            img.verify()
        with Image.open(path) as img:
            if img.mode != "RGB":
                img = img.convert("RGB")
            w, h = img.size
            if w < 10 or h < 10:
                return False, f"Image too small: {w}x{h}"
        return True, ""
    except Exception as exc:
        return False, f"Invalid image: {exc}"


def _resize_if_needed(path: str) -> str:
    with Image.open(path) as img:
        if img.mode != "RGB":
            img = img.convert("RGB")
        w, h = img.size
        if max(w, h) > MAX_IMAGE_DIMENSION:
            scale = MAX_IMAGE_DIMENSION / max(w, h)
            new_size = (int(w * scale), int(h * scale))
            img = img.resize(new_size, Image.Resampling.LANCZOS)
        tmp_path = path + ".hf_resized.jpg"
        img.save(tmp_path, format="JPEG", quality=90)
        return tmp_path


def _get_client():
    try:
        from huggingface_hub import InferenceClient
    except ImportError as exc:
        raise RuntimeError("huggingface_hub is not installed") from exc

    token = settings.HF_TOKEN
    if not token:
        raise RuntimeError("HF_TOKEN is not configured")
    return InferenceClient(provider=settings.HF_PROVIDER, token=token)


def _run_detection(image_path: str, model: str) -> list[dict[str, Any]]:
    client = _get_client()
    result = client.object_detection(image_path, model=model)
    detections = []
    if hasattr(result, "objects"):
        for obj in result.objects:
            box = getattr(obj, "box", None) or getattr(obj, "bbox", None) or {}
            detections.append({
                "label": getattr(obj, "label", "unknown"),
                "score": float(getattr(obj, "score", 0.0)),
                "bbox": {
                    "xmin": int(box.get("xmin", 0) if isinstance(box, dict) else getattr(box, "xmin", 0)),
                    "ymin": int(box.get("ymin", 0) if isinstance(box, dict) else getattr(box, "ymin", 0)),
                    "xmax": int(box.get("xmax", 0) if isinstance(box, dict) else getattr(box, "xmax", 0)),
                    "ymax": int(box.get("ymax", 0) if isinstance(box, dict) else getattr(box, "ymax", 0)),
                },
            })
    elif isinstance(result, list):
        for obj in result:
            if isinstance(obj, dict):
                box = obj.get("box", obj.get("bbox", {}))
                detections.append({
                    "label": obj.get("label", "unknown"),
                    "score": float(obj.get("score", obj.get("confidence", 0.0))),
                    "bbox": {
                        "xmin": int(box.get("xmin", 0)) if isinstance(box, dict) else 0,
                        "ymin": int(box.get("ymin", 0)) if isinstance(box, dict) else 0,
                        "xmax": int(box.get("xmax", 0)) if isinstance(box, dict) else 0,
                        "ymax": int(box.get("ymax", 0)) if isinstance(box, dict) else 0,
                    },
                })
    return detections


def detect_objects(
    image_paths: list[str],
    asset_categories: list[str],
    max_retries: int = 2,
    timeout: float = 60.0,
    model: str | None = None,
) -> list[dict[str, Any]]:
    if not asset_categories or not image_paths:
        return []

    active_model = model or settings.HF_MODEL
    threshold = settings.HF_CONFIDENCE_THRESHOLD

    per_image_label_counts: dict[str, list[int]] = {}
    per_image_label_confs: dict[str, list[float]] = {}
    per_image_label_bboxes: dict[str, list[dict[str, int]]] = {}

    for path in image_paths:
        ok, err = _validate_image(path)
        if not ok:
            logger.warning("Skipping image %s: %s", path, err)
            continue

        tmp_path = None
        try:
            tmp_path = _resize_if_needed(path)
        except Exception as exc:
            logger.warning("Failed to process image %s: %s", path, exc)
            continue

        last_err = None
        image_dets: list[dict[str, Any]] = []
        for attempt in range(max_retries):
            try:
                image_dets = _run_detection(tmp_path, active_model)
                break
            except Exception as exc:
                last_err = exc
                logger.warning("HF detection attempt %d failed for %s: %s", attempt + 1, path, exc)
                time.sleep(2 ** attempt)
        else:
            logger.error("HF detection failed after %d attempts for %s: %s", max_retries, path, last_err)

        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)

        filtered = [d for d in image_dets if d["score"] >= threshold]
        deduped = _nms_per_label(filtered, NMS_IOU_THRESHOLD)

        grouped: dict[str, list[dict[str, Any]]] = {}
        for det in deduped:
            mapped = _map_label(det["label"], asset_categories)
            if mapped:
                grouped.setdefault(mapped, []).append(det)

        for label, dets in grouped.items():
            per_image_label_counts.setdefault(label, []).append(len(dets))
            per_image_label_confs.setdefault(label, []).extend([d["score"] for d in dets])
            per_image_label_bboxes.setdefault(label, []).extend([d["bbox"] for d in dets])

    results: list[dict[str, Any]] = []
    for label in asset_categories:
        counts = per_image_label_counts.get(label, [])
        if not counts:
            continue
        best_count = max(counts)
        confs = per_image_label_confs.get(label, [])
        avg_conf = sum(confs) / len(confs) if confs else 0.0
        best_conf = max(confs) if confs else 0.0
        bboxes = per_image_label_bboxes.get(label, [])
        results.append({
            "object_name": label,
            "count": best_count,
            "confidence": round(avg_conf, 4),
            "best_confidence": round(best_conf, 4),
            "bounding_boxes": bboxes,
            "raw_detections": [],
        })

    results.sort(key=lambda r: r["count"], reverse=True)
    return results


def detect_for_scan(
    db: Session,
    scan_id: int,
    project_id: int,
    image_paths: list[str],
    model: str | None = None,
) -> list[dict[str, Any]]:
    categories = _get_asset_categories(db, project_id)
    return detect_objects(image_paths, categories, model=model)


class HuggingFaceDetectionService(DetectionService):
    def __init__(self):
        self.model = settings.HF_MODEL

    def detect_objects(
        self,
        image_paths: list[str],
        asset_categories: list[str],
        model: str | None = None,
    ) -> list[dict[str, Any]]:
        return detect_objects(image_paths, asset_categories, model=model or self.model)

    def detect_for_scan(
        self,
        db: Session,
        scan_id: int,
        project_id: int,
        image_paths: list[str],
        model: str | None = None,
    ) -> list[dict[str, Any]]:
        return detect_for_scan(db, scan_id, project_id, image_paths, model=model or self.model)
