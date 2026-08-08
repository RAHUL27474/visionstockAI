"""
Local Zero-Shot Object Detection Service

Uses Hugging Face Transformers locally with zero-shot object detection models.
This enables detection of arbitrary object classes beyond COCO's 80 classes
by providing text prompts (project asset categories).

Requires:
    pip install transformers torch

Models:
    - google/owlvit-base-patch32
    - google/owlv2-base-patch16-ensemble
    - IDEA-Research/grounding-dino-base
"""
import logging
import os
import tempfile
from typing import Any

from PIL import Image

from app.core.config import settings
from app.services.detection_service import DetectionService
from app.models.project import Project
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

try:
    import torch
    from transformers import AutoProcessor, AutoModelForZeroShotObjectDetection
    _TRANSFORMERS_AVAILABLE = True
except ImportError:
    _TRANSFORMERS_AVAILABLE = False


def _get_asset_categories(db: Session, project_id: int) -> list[str]:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        return []
    try:
        if project.asset_categories:
            import json
            return json.loads(project.asset_categories)
    except (json.JSONDecodeError, TypeError):
        pass
    return []


def _load_model(model_name: str):
    if not _TRANSFORMERS_AVAILABLE:
        raise RuntimeError("transformers and torch are required for local zero-shot detection. Install with: pip install transformers torch")
    processor = AutoProcessor.from_pretrained(model_name)
    model = AutoModelForZeroShotObjectDetection.from_pretrained(model_name)
    return processor, model


def _run_zero_shot_detection(
    image_path: str,
    candidate_labels: list[str],
    model_name: str,
    threshold: float = 0.25,
) -> list[dict[str, Any]]:
    processor, model = _load_model(model_name)

    image = Image.open(image_path).convert("RGB")
    text_queries = [f"a photo of a {label.lower()}" for label in candidate_labels]

    inputs = processor(images=image, text=text_queries, return_tensors="pt")

    with torch.no_grad():
        outputs = model(**inputs)

    target_sizes = torch.tensor([image.size[::-1]])

    if hasattr(processor, "post_process_grounded_object_detection"):
        try:
            results = processor.post_process_grounded_object_detection(
                outputs,
                target_sizes=target_sizes,
                threshold=threshold,
                text_labels=[text_queries],
            )
        except TypeError:
            try:
                results = processor.post_process_grounded_object_detection(
                    outputs,
                    input_ids=inputs.input_ids,
                    target_sizes=target_sizes,
                    box_threshold=threshold,
                    text_threshold=threshold,
                )
            except TypeError:
                results = processor.post_process_grounded_object_detection(
                    outputs,
                    target_sizes=target_sizes,
                    threshold=threshold,
                )
    elif hasattr(processor, "post_process_object_detection"):
        results = processor.post_process_object_detection(
            outputs,
            target_sizes=target_sizes,
            threshold=threshold,
        )
    else:
        raise RuntimeError(f"Processor for {model_name} does not have a supported post_process method")

    detections = []
    for result in results:
        for score, label_id, box in zip(result["scores"], result["labels"], result["boxes"]):
            score_val = score.item()
            label_id_val = label_id.item()
            label_text = candidate_labels[label_id_val] if label_id_val < len(candidate_labels) else str(label_id_val)
            box_list = box.tolist()
            detections.append({
                "label": label_text,
                "score": score_val,
                "bbox": {
                    "xmin": int(box_list[0]),
                    "ymin": int(box_list[1]),
                    "xmax": int(box_list[2]),
                    "ymax": int(box_list[3]),
                },
            })

    return detections


class LocalZeroShotDetectionService(DetectionService):
    def __init__(self, model_name: str | None = None):
        self.model_name = model_name or getattr(settings, "LOCAL_ZERO_SHOT_MODEL", "google/owlvit-base-patch32")
        self.threshold = getattr(settings, "HF_CONFIDENCE_THRESHOLD", 0.50)

    def detect_objects(
        self,
        image_paths: list[str],
        asset_categories: list[str],
    ) -> list[dict[str, Any]]:
        if not _TRANSFORMERS_AVAILABLE:
            raise RuntimeError("transformers and torch are required for local zero-shot detection")
        if not asset_categories or not image_paths:
            return []

        raw_detections: list[dict[str, Any]] = []
        for path in image_paths:
            if not os.path.exists(path):
                continue
            try:
                dets = _run_zero_shot_detection(path, asset_categories, self.model_name, self.threshold)
                for det in dets:
                    det["_source_image"] = path
                raw_detections.extend(dets)
            except Exception as exc:
                logger.warning("Zero-shot detection failed for %s: %s", path, exc)

        grouped: dict[str, list[dict[str, Any]]] = {}
        for det in raw_detections:
            label = det.get("label", "Unknown")
            grouped.setdefault(label, []).append(det)

        results: list[dict[str, Any]] = []
        for label, dets in grouped.items():
            count = len(dets)
            confidences = [d["score"] for d in dets]
            avg_conf = sum(confidences) / len(confidences) if confidences else 0.0
            best_conf = max(confidences) if confidences else 0.0
            bboxes = [d["bbox"] for d in dets]
            results.append({
                "object_name": label,
                "count": count,
                "confidence": round(avg_conf, 4),
                "best_confidence": round(best_conf, 4),
                "bounding_boxes": bboxes,
                "raw_detections": dets,
            })

        results.sort(key=lambda r: r["count"], reverse=True)
        return results

    def detect_for_scan(
        self,
        db: Session,
        scan_id: int,
        project_id: int,
        image_paths: list[str],
    ) -> list[dict[str, Any]]:
        categories = _get_asset_categories(db, project_id)
        return self.detect_objects(image_paths, categories)
