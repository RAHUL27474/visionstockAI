"""
OpenAI Detection Service

Uses OpenAI GPT-4o for vision-based object detection.
"""
import os
import json
import base64
from typing import Any
from collections import Counter
from sqlalchemy.orm import Session
from openai import OpenAI
from app.core.config import settings
from app.services.detection_service import DetectionService
from app.models.project import Project

LABEL_MAPPING = {
    "dining table": "Table",
    "tv": "Monitor",
    "chair": "Chair",
    "person": "Person",
    "laptop": "Laptop",
    "mouse": "Mouse",
    "keyboard": "Keyboard",
    "cell phone": "Cell Phone",
    "book": "Book",
    "cup": "Cup",
    "bottle": "Bottle",
    "refrigerator": "Refrigerator",
}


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


def _encode_image(image_path: str) -> str:
    with open(image_path, "rb") as f:
        return base64.standard_b64encode(f.read()).decode("utf-8")


def _detect_with_openai(image_paths: list[str], asset_categories: list[str], model: str) -> list[dict[str, Any]]:
    if not asset_categories or not image_paths:
        return []

    client = OpenAI(api_key=settings.OPENAI_API_KEY)
    categories_text = ", ".join(asset_categories)
    prompt = (
        f"Detect and count these object types in the image: {categories_text}. "
        "Return JSON only in this exact format: [{\"object_name\": \"Chair\", \"count\": 2}]"
    )

    per_image_counts: dict[str, list[int]] = {}
    per_image_confs: dict[str, list[float]] = {}
    last_backend_error: str | None = None

    for path in image_paths:
        try:
            b64 = _encode_image(path)
            response = client.chat.completions.create(
                model=model,
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt},
                            {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}"}},
                        ],
                    }
                ],
                max_tokens=1024,
                temperature=0.1,
            )
            text = response.choices[0].message.content or ""
            text = text.strip()
            if text.startswith("```"):
                text = text.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
            data = json.loads(text)
            if not isinstance(data, list):
                continue
            for item in data:
                name = item.get("object_name", "Unknown")
                count = int(item.get("count", 1))
                conf = float(item.get("confidence", 0.8))
                if name in asset_categories:
                    per_image_counts.setdefault(name, []).append(max(count, 0))
                    per_image_confs.setdefault(name, []).append(conf)
        except Exception as exc:
            msg = str(exc)
            if "does not support image input" in msg or "image input" in msg.lower():
                raise RuntimeError(f"Model '{model}' does not support image input. Please switch to a vision-capable model/provider.") from exc
            last_backend_error = msg
            continue

    if not per_image_counts and last_backend_error:
        raise RuntimeError(f"OpenAI detection failed: {last_backend_error}")

    results = []
    for name in asset_categories:
        counts = per_image_counts.get(name, [])
        if not counts:
            continue
        best_count = max(counts)
        confs = per_image_confs.get(name, [])
        avg_conf = sum(confs) / len(confs) if confs else 0.0
        results.append({
            "object_name": name,
            "count": best_count,
            "confidence": round(avg_conf, 2),
        })
    return results


def detect_for_scan(
    db: Session,
    scan_id: int,
    project_id: int,
    image_paths: list[str],
    model: str | None = None,
) -> list[dict[str, Any]]:
    categories = _get_asset_categories(db, project_id)
    active_model = model or settings.OPENAI_MODEL
    return _detect_with_openai(image_paths, categories, active_model)


class OpenAIDetectionService(DetectionService):
    def __init__(self):
        self.model = settings.OPENAI_MODEL

    def detect_objects(
        self,
        image_paths: list[str],
        asset_categories: list[str],
        model: str | None = None,
    ) -> list[dict[str, Any]]:
        active_model = model or self.model
        return _detect_with_openai(image_paths, asset_categories, active_model)

    def detect_for_scan(
        self,
        db: Session,
        scan_id: int,
        project_id: int,
        image_paths: list[str],
        model: str | None = None,
    ) -> list[dict[str, Any]]:
        return detect_for_scan(db, scan_id, project_id, image_paths, model=model or self.model)
