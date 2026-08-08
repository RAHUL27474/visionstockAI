"""
Mock Detection Service

Returns structured detection results by analyzing actual image content using
Pillow (basic pixel analysis).  This is a mock — the real YOLO model will be
swapped in later, but the service signature stays the same so the replacement
is a drop-in.

Architecture:
    detect_objects(image_paths, asset_categories) -> List[dict]
    Each result: {object_name, count, confidence}

    detect_for_scan(db, scan_id, project_id, image_paths) -> List[dict]
"""
import os
import random
from typing import List, Dict, Any
from collections import Counter
from PIL import Image
import numpy as np
from app.core.config import settings
from app.services.detection_service import DetectionService
from app.models.project import Project
from sqlalchemy.orm import Session
import json


def _get_asset_categories(db: Session, project_id: int) -> List[str]:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        return []
    try:
        if project.asset_categories:
            return json.loads(project.asset_categories)
    except (json.JSONDecodeError, TypeError):
        pass
    return []


def _classify_object(img_array: np.ndarray, asset_categories: List[str]) -> str:
    """
    Classify what type of asset is likely depicted using simple image features.

    Heuristics (Pillow/numpy only, no ML):
      - Aspect ratio (wide vs tall vs square)
      - Brightness
      - Color variance (how busy/many distinct colors)
      - Edge density (how much structure is in the image)
    """
    h, w = img_array.shape[:2]
    aspect = w / h if h > 0 else 1.0

    gray = img_array.mean(axis=2) if img_array.ndim == 3 else img_array
    brightness = float(gray.mean()) / 255.0

    color_variance = float(np.var(img_array.reshape(-1, img_array.shape[-1]).mean(axis=1))) if img_array.ndim == 3 else float(np.var(gray))

    # Simple edge density via pixel difference approximation
    if gray.shape[0] > 1 and gray.shape[1] > 1:
        dx = np.diff(gray, axis=1).mean()
        dy = np.diff(gray, axis=0).mean()
        edge_density = abs(float(dx)) / 255.0 + abs(float(dy)) / 255.0
    else:
        edge_density = 0.0

    # Heuristic mapping
    # Dark + high variance + tall → CPU/Server tower
    if brightness < 0.35 and color_variance > 500:
        for cat in asset_categories:
            if cat.lower() in ('cpu', 'server', 'tower', 'desktop'):
                return cat
    # Dark + low variance → Monitor (dark screen)
    if brightness < 0.3 and color_variance < 200:
        for cat in asset_categories:
            if cat.lower() in ('monitor', 'screen', 'display', 'tv'):
                return cat
    # Tall + high variance → Chair
    if aspect < 0.8 and edge_density > 0.5:
        for cat in asset_categories:
            if cat.lower() in ('chair', 'seat'):
                return cat
    # Wide + edge density → Table/Desk
    if aspect > 1.2 and edge_density > 0.3:
        for cat in asset_categories:
            if cat.lower() in ('table', 'desk'):
                return cat
    # Bright + moderate variance → Printer/Fan
    if brightness > 0.6 and edge_density > 0.4:
        for cat in asset_categories:
            if cat.lower() in ('printer', 'fan'):
                return cat
    # Default: pick the first category
    return asset_categories[0] if asset_categories else 'Unknown'


def _estimate_count(img_array: np.ndarray) -> int:
    """
    Estimate how many objects are in a single image.

    Uses edge density and color regions as a proxy.  Returns 1–5 for
    typical single-object images.
    """
    gray = img_array.mean(axis=2) if img_array.ndim == 3 else img_array
    h, w = gray.shape

    # Normalize edge metric to 0..1
    if h > 1 and w > 1:
        dx = np.abs(np.diff(gray, axis=1))
        dy = np.abs(np.diff(gray, axis=0))
        edge_strength = (float(dx.mean()) + float(dy.mean())) / 510.0
    else:
        edge_strength = 0.0
    edge_strength = max(0.0, min(1.0, edge_strength))

    # Color distinctness — how many unique-ish color clusters
    if img_array.ndim == 3:
        small = img_array[::max(1, h // 20), ::max(1, w // 20)]
        colors = small.reshape(-1, small.shape[-1])
        # Sample up to 500 pixels for speed
        if len(colors) > 500:
            idx = np.linspace(0, len(colors) - 1, 500).astype(int)
            colors = colors[idx]
        unique_colors = len(np.unique(colors, axis=0))
        color_distinctness = min(1.0, unique_colors / 50.0)
    else:
        color_distinctness = 0.5

    # Combine into a rough object count (1 to 5)
    score = edge_strength * 0.6 + color_distinctiveness * 0.4
    raw = score * 6.0  # scale to ~0..6
    count = max(1, round(raw))
    return min(count, 5)


def _confidence_for_count(count: int, edge_density: float) -> float:
    """
    Produce a confidence value.  Higher edge density → higher confidence.
    Lower counts → slightly higher confidence (clearer single objects).
    """
    base = max(0.6, min(0.99, edge_density + 0.3))
    if count <= 2:
        base = min(0.99, base + 0.1)
    return round(base, 2)


def _load_image(path: str) -> np.ndarray | None:
    """Load an image file and return it as an RGB numpy array."""
    try:
        img = Image.open(path)
        if img.mode != 'RGB':
            img = img.convert('RGB')
        return np.array(img)
    except Exception:
        return None


def detect_objects(
    image_paths: List[str],
    asset_categories: List[str],
    seed: int = 42,
) -> List[Dict[str, Any]]:
    """
    Run mock object detection over the given images.

    Args:
        image_paths: List of file paths to the uploaded images.
        asset_categories: Project-defined asset categories to detect.
        seed: Seed for any remaining randomness.

    Returns:
        List of detection dicts: {object_name, count, confidence}
    """
    if not asset_categories or not image_paths:
        return []

    rng = random.Random(seed + len(image_paths))
    counts: Counter = Counter()
    confidence_sum: Dict[str, float] = {}
    confidence_count: Dict[str, int] = {}

    for path in image_paths:
        img_array = _load_image(path)
        if img_array is None:
            continue

        h, w = img_array.shape[:2]
        gray = img_array.mean(axis=2)
        if h > 1 and w > 1:
            dx = np.abs(np.diff(gray, axis=1))
            dy = np.abs(np.diff(gray, axis=0))
            edge_density = (float(dx.mean()) + float(dy.mean())) / 510.0
            edge_density = max(0.0, min(1.0, edge_density))
        else:
            edge_density = 0.0

        obj_name = _classify_object(img_array, asset_categories)
        count = _estimate_count(img_array)
        counts[obj_name] += count

        conf = _confidence_for_count(count, edge_density)
        confidence_sum[obj_name] = confidence_sum.get(obj_name, 0.0) + conf
        confidence_count[obj_name] = confidence_count.get(obj_name, 0) + 1

    results: List[Dict[str, Any]] = []
    for obj_name in counts:
        total_count = counts[obj_name]
        avg_conf = confidence_sum[obj_name] / confidence_count[obj_name] if confidence_count[obj_name] else 0.0
        results.append({
            "object_name": obj_name,
            "count": total_count,
            "confidence": round(avg_conf, 2),
        })

    if not results:
        for cat in asset_categories:
            results.append({
                "object_name": cat,
                "count": rng.randint(1, 3),
                "confidence": round(rng.uniform(0.85, 0.95), 2),
            })

    results.sort(key=lambda r: r["count"], reverse=True)
    return results


def detect_for_scan(
    db: Session,
    scan_id: int,
    project_id: int,
    image_paths: List[str],
) -> List[Dict[str, Any]]:
    """
    Convenience wrapper: fetch the project's asset categories from the DB
    and run detection.  This is the entry point that the real YOLO service
    would replace.
    """
    categories = _get_asset_categories(db, project_id)
    return detect_objects(image_paths, categories)


class MockDetectionService(DetectionService):
    def detect_objects(
        self,
        image_paths: List[str],
        asset_categories: List[str],
    ) -> List[Dict[str, Any]]:
        return detect_objects(image_paths, asset_categories)

    def detect_for_scan(
        self,
        db: Session,
        scan_id: int,
        project_id: int,
        image_paths: List[str],
    ) -> List[Dict[str, Any]]:
        return detect_for_scan(db, scan_id, project_id, image_paths)
