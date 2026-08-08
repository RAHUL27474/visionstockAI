"""
Duplicate Detection Service

Provides a clean interface for handling duplicate detections across multiple
images.  The same physical object may appear in several uploaded images, so we
must avoid blindly summing counts.

For now this service:
  - keeps raw per-image detections
  - provides a clean interface for future cross-image duplicate matching
  - implements a basic label-level aggregation (no advanced multi-view matching)

Advanced multi-view matching (e.g. cosine-similarity of embeddings or
geometric verification) is left as a future improvement.
"""
import json
from typing import Any


def aggregate_raw_detections(raw_detections: list[dict[str, Any]]) -> list[dict[str, Any]]:
    if not raw_detections:
        return []

    grouped: dict[str, list[dict[str, Any]]] = {}
    for det in raw_detections:
        label = det.get("object_name", "Unknown")
        grouped.setdefault(label, []).append(det)

    aggregated = []
    for label, dets in grouped.items():
        count = sum(d.get("count", 1) for d in dets)
        confidences = [d.get("confidence", 0.0) for d in dets]
        avg_conf = sum(confidences) / len(confidences) if confidences else 0.0
        best_conf = max(confidences) if confidences else 0.0
        bboxes = []
        for d in dets:
            bboxes.extend(d.get("bounding_boxes", []))
        aggregated.append({
            "object_name": label,
            "count": count,
            "confidence": round(avg_conf, 4),
            "best_confidence": round(best_conf, 4),
            "bounding_boxes": bboxes,
            "raw_detections": dets,
            "image_count": len({d.get("_source_image") for d in dets if d.get("_source_image")}),
        })

    aggregated.sort(key=lambda r: r["count"], reverse=True)
    return aggregated


def build_inventory_counts(aggregated: list[dict[str, Any]]) -> dict[str, int]:
    return {item["object_name"]: item["count"] for item in aggregated}


def compute_trust_score(
    avg_confidence: float,
    image_count: int,
    manual_corrections: int,
    coverage_ratio: float = 1.0,
    quality_score: float = 1.0,
) -> float:
    confidence_component = min(40.0, avg_confidence * 40.0)
    coverage_component = min(25.0, coverage_ratio * 25.0)
    quality_component = min(20.0, quality_score * 20.0)
    correction_penalty = min(15.0, manual_corrections * 1.5)
    return round(min(100.0, max(0.0, confidence_component + coverage_component + quality_component + (15.0 - correction_penalty))), 2)
