"""
Grok Detection Service

Uses xAI Grok for vision-based object detection via direct HTTP.
"""
import os
import json
import base64
import mimetypes
from typing import Any
from sqlalchemy.orm import Session
import httpx

from app.core.config import settings
from app.services.detection_service import DetectionService
from app.models.project import Project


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


SUPPORTED_IMAGE_MIME_TYPES = {"image/jpeg", "image/png"}


def _encode_image(image_path: str) -> tuple[str, str]:
    mime_type, _ = mimetypes.guess_type(image_path)
    if mime_type == "image/jpg":
        mime_type = "image/jpeg"
    if mime_type not in SUPPORTED_IMAGE_MIME_TYPES:
        ext = os.path.splitext(image_path)[1] or "unknown"
        raise RuntimeError(
            f"Grok supports only JPG/JPEG and PNG images. Unsupported file type: {ext}."
        )
    with open(image_path, "rb") as f:
        return base64.standard_b64encode(f.read()).decode("utf-8"), mime_type


def _format_grok_error(response: httpx.Response) -> str:
    try:
        body = response.json()
    except json.JSONDecodeError:
        body_text = response.text.strip()
        return body_text[:500] if body_text else response.reason_phrase

    error = body.get("error") if isinstance(body, dict) else None
    if isinstance(error, dict):
        message = error.get("message") or error.get("code") or error.get("type")
        return str(message) if message else json.dumps(error)[:500]
    if isinstance(error, str):
        return error
    return json.dumps(body)[:500]


def _detect_with_grok(image_paths: list[str], asset_categories: list[str], model: str) -> list[dict[str, Any]]:
    if not asset_categories or not image_paths:
        return []

    api_key = settings.GROK_API_KEY
    if not api_key:
        raise RuntimeError("Grok API key is not configured. Set GROK_API_KEY in backend .env.")

    categories_text = ", ".join(asset_categories)
    prompt = (
        f"Detect and count these object types in the image: {categories_text}. "
        "Return JSON only in this exact format: {\"results\": [{\"object_name\": \"Chair\", \"count\": 2}]}"
    )

    per_image_counts: dict[str, list[int]] = {}
    per_image_confs: dict[str, list[float]] = {}
    last_backend_error: str | None = None

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    base_url = "https://api.x.ai/v1"

    for path in image_paths:
        try:
            b64, mime_type = _encode_image(path)
            payload = {
                "model": model,
                "messages": [
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt},
                            {
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:{mime_type};base64,{b64}",
                                    "detail": "high",
                                },
                            },
                        ],
                    }
                ],
                "max_tokens": 1024,
                "temperature": 0.1,
            }
            with httpx.Client(timeout=60) as client:
                response = client.post(f"{base_url}/chat/completions", headers=headers, json=payload)
            if response.status_code >= 400:
                detail = _format_grok_error(response)
                raise RuntimeError(f"Grok API returned {response.status_code}: {detail}")
            body = response.json()

            text = ""
            try:
                text = body["choices"][0]["message"]["content"] or ""
            except Exception:
                text = ""

            text = text.strip()
            if text.startswith("```"):
                text = text.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
            data = json.loads(text)
            items = data.get("results", data) if isinstance(data, dict) else data
            if not isinstance(items, list):
                continue
            for item in items:
                name = item.get("object_name", "Unknown")
                count = int(item.get("count", 1))
                conf = float(item.get("confidence", 0.8))
                if name in asset_categories:
                    per_image_counts.setdefault(name, []).append(max(count, 0))
                    per_image_confs.setdefault(name, []).append(conf)
        except Exception as exc:
            msg = str(exc)
            if "does not support image input" in msg or "cannot read" in msg or "image input" in msg:
                raise RuntimeError(
                    f"Model '{model}' does not support image input. "
                    "Use a Grok vision-capable model such as 'grok-4.5'."
                ) from exc
            if "invalid api key" in msg.lower() or "incorrect api key" in msg.lower() or "unauthorized" in msg.lower():
                raise RuntimeError("Grok API key is invalid. Check GROK_API_KEY in backend .env.") from exc
            last_backend_error = msg
            continue

    if not per_image_counts and last_backend_error:
        raise RuntimeError(f"Grok detection failed: {last_backend_error}")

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
    active_model = model or settings.GROK_MODEL
    return _detect_with_grok(image_paths, categories, active_model)


class GrokDetectionService(DetectionService):
    def __init__(self):
        self.model = settings.GROK_MODEL

    def detect_objects(
        self,
        image_paths: list[str],
        asset_categories: list[str],
        model: str | None = None,
    ) -> list[dict[str, Any]]:
        active_model = model or self.model
        return _detect_with_grok(image_paths, asset_categories, active_model)

    def detect_for_scan(
        self,
        db: Session,
        scan_id: int,
        project_id: int,
        image_paths: list[str],
        model: str | None = None,
    ) -> list[dict[str, Any]]:
        return detect_for_scan(db, scan_id, project_id, image_paths, model=model or self.model)
