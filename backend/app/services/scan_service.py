from sqlalchemy.orm import Session
from app.models.scan import Scan, ScanStatus
from app.models.detection_result import DetectionResult
from app.models.location import Location
from app.models.project import Project
from app.models.audit_history import AuditHistory
from app.schemas.scan import ScanCreate, ScanResultResponse
from app.services.detection_service import DetectionService
from app.services.huggingface_detection_service import HuggingFaceDetectionService
from app.services.mock_detection_service import MockDetectionService
from app.services.local_zeroshot_detection_service import LocalZeroShotDetectionService
from app.services.duplicate_detection_service import aggregate_raw_detections, compute_trust_score
from app.services.storage_service import get_storage_service
from app.core.config import settings
from typing import List, Optional, Dict, Any
from datetime import datetime
import json
import os
import tempfile


_detection_service: DetectionService | None = None


def get_detection_service(provider: str | None = None, model: str | None = None) -> DetectionService:
    global _detection_service
    if provider is None:
        provider = getattr(settings, "DETECTION_PROVIDER", "mock")
    if provider == "huggingface":
        svc = HuggingFaceDetectionService()
    elif provider == "local-zeroshot":
        svc = LocalZeroShotDetectionService()
    elif provider == "rfdetr":
        from app.services.rf_detr_service import RFDETRDetectionService
        svc = RFDETRDetectionService()
    elif provider == "openai":
        from app.services.openai_detection_service import OpenAIDetectionService
        svc = OpenAIDetectionService()
    elif provider == "anthropic":
        from app.services.anthropic_detection_service import AnthropicDetectionService
        svc = AnthropicDetectionService()
    elif provider == "grok":
        from app.services.grok_detection_service import GrokDetectionService
        svc = GrokDetectionService()
    else:
        svc = MockDetectionService()
    if model and hasattr(svc, "model"):
        svc.model = model
    return svc


def get_scan(db: Session, scan_id: int, project_id: int, user_id: int) -> Optional[Scan]:
    return db.query(Scan).filter(
        Scan.id == scan_id,
        Scan.project_id == project_id,
    ).join(Scan.project).filter(
        Scan.project.has(owner_id=user_id)
    ).first()


def get_scans(db: Session, project_id: int, location_id: Optional[int] = None, skip: int = 0, limit: int = 50) -> List[Scan]:
    query = db.query(Scan).filter(Scan.project_id == project_id)
    if location_id:
        query = query.filter(Scan.location_id == location_id)
    return query.order_by(Scan.created_at.desc()).offset(skip).limit(limit).all()


def create_scan(db: Session, scan: ScanCreate, user_id: int) -> Optional[Scan]:
    project = db.query(Project).filter(Project.id == scan.project_id, Project.owner_id == user_id).first()
    if not project:
        return None
    location = db.query(Location).filter(Location.id == scan.location_id, Location.project_id == scan.project_id).first()
    if not location:
        return None

    db_scan = Scan(
        project_id=scan.project_id,
        location_id=scan.location_id,
        status=ScanStatus.PENDING,
        image_count=scan.image_count,
        image_paths=scan.image_paths,
        detection_provider=getattr(scan, "detection_provider", None) or getattr(settings, "DETECTION_PROVIDER", "mock"),
        model=getattr(scan, "model", None),
    )
    db.add(db_scan)
    db.commit()
    db.refresh(db_scan)
    return db_scan


def update_scan_status(db: Session, scan_id: int, project_id: int, user_id: int, status: str,
                       error_message: Optional[str] = None) -> Optional[Scan]:
    db_scan = get_scan(db, scan_id, project_id, user_id)
    if not db_scan:
        return None
    db_scan.status = status
    if error_message:
        db_scan.error_message = error_message
    if status == "completed":
        db_scan.processed_at = datetime.utcnow()
    db.commit()
    db.refresh(db_scan)
    return db_scan


def save_detection_results(db: Session, scan_id: int, project_id: int, results: List[Dict[str, Any]], user_id: int) -> Optional[Dict]:
    db_scan = get_scan(db, scan_id, project_id, user_id)
    if not db_scan:
        return None

    db.execute(DetectionResult.__table__.delete().where(DetectionResult.scan_id == scan_id))
    db.flush()

    object_counts = {}
    total_confidence = 0.0

    for result in results:
        detection = DetectionResult(
            scan_id=scan_id,
            object_name=result.get("object_name", "Unknown"),
            count=result.get("count", 1),
            confidence=result.get("confidence", 0.0),
            bounding_box=json.dumps(result.get("bounding_boxes", [])),
            bbox_xmin=result.get("bbox_xmin"),
            bbox_ymin=result.get("bbox_ymin"),
            bbox_xmax=result.get("bbox_xmax"),
            bbox_ymax=result.get("bbox_ymax"),
            ai_count=result.get("ai_count", result.get("count", 1)),
            final_count=result.get("count", 1),
            is_manually_corrected=result.get("is_manually_corrected", 0),
            verified=result.get("verified", 0),
        )
        db.add(detection)
        obj_name = result.get("object_name", "Unknown")
        object_counts[obj_name] = object_counts.get(obj_name, 0) + result.get("count", 1)
        total_confidence += result.get("confidence", 0.0)

    db_scan.total_objects_detected = sum(object_counts.values())
    db_scan.avg_confidence = total_confidence / len(results) if results else 0.0
    db_scan.trust_score = min(100.0, (db_scan.avg_confidence * 100) + 20.0)
    db_scan.status = ScanStatus.COMPLETED
    db_scan.processed_at = datetime.utcnow()

    db.commit()
    db.refresh(db_scan)
    return get_scan_results(db, scan_id, project_id, user_id)


def detect_scan(db: Session, scan_id: int, project_id: int, user_id: int, detection_provider: str | None = None, model: str | None = None) -> Optional[Dict]:
    db_scan = get_scan(db, scan_id, project_id, user_id)
    if not db_scan:
        return None

    image_paths = []
    if db_scan.image_paths:
        try:
            parsed = json.loads(db_scan.image_paths)
            if isinstance(parsed, list):
                image_paths = [p for p in parsed if isinstance(p, str)]
            elif isinstance(parsed, str):
                image_paths = [parsed]
        except (json.JSONDecodeError, TypeError):
            raw = db_scan.image_paths.strip()
            if raw.startswith("[") and raw.endswith("]"):
                raw = raw[1:-1]
            for sep in [",", "\n"]:
                if sep in raw:
                    image_paths = [p.strip().strip("\"'") for p in raw.split(sep) if p.strip()]
                    break
            if not image_paths:
                image_paths = [raw]

    db_scan.status = ScanStatus.PROCESSING
    db_scan.detection_provider = detection_provider or getattr(settings, "DETECTION_PROVIDER", "mock")
    db_scan.model = model
    db.commit()

    temp_files: list[str] = []
    try:
        local_paths: list[str] = []
        for storage_path in image_paths:
            if not storage_path:
                continue
            if storage_path.startswith("http://") or storage_path.startswith("https://"):
                local_paths.append(storage_path)
                continue
            if os.path.exists(storage_path):
                local_paths.append(storage_path)
                continue
            try:
                storage = get_storage_service()
                data = storage.download_bytes(storage_path)
                suffix = os.path.splitext(storage_path)[1] or ".jpg"
                tmp = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
                tmp.write(data)
                tmp.close()
                temp_files.append(tmp.name)
                local_paths.append(tmp.name)
            except Exception:
                continue

        service = get_detection_service(detection_provider, model)
        detection_results = service.detect_for_scan(db, scan_id, project_id, local_paths)
    finally:
        for tmp in temp_files:
            try:
                os.remove(tmp)
            except OSError:
                pass

    results = save_detection_results(db, scan_id, project_id, detection_results, user_id)
    return results


def save_scan_results(
    db: Session,
    scan_id: int,
    project_id: int,
    user_id: int,
    final_results: List[Dict[str, Any]],
) -> Optional[Dict]:
    db_scan = get_scan(db, scan_id, project_id, user_id)
    if not db_scan:
        return None

    existing_results = db.query(DetectionResult).filter(DetectionResult.scan_id == scan_id).all()
    existing_map = {r.object_name: r for r in existing_results}

    object_counts: Dict[str, int] = {}
    total_confidence = 0.0
    processed_count = 0

    for result in final_results:
        obj_name = result.get("object_name", "Unknown")
        count = result.get("count", 0)
        confidence = result.get("confidence", 0.0)
        is_corrected = result.get("is_manually_corrected", False)
        ai_count = result.get("ai_count", count)
        bboxes = result.get("bounding_boxes", [])
        primary_bbox = bboxes[0] if bboxes else {}

        object_counts[obj_name] = object_counts.get(obj_name, 0) + count
        total_confidence += confidence
        processed_count += 1

        if obj_name in existing_map:
            existing = existing_map[obj_name]
            existing.count = count
            existing.final_count = count
            existing.confidence = confidence
            existing.is_manually_corrected = 1 if is_corrected else 0
            existing.verified = 1 if result.get("verified") else existing.verified
            if primary_bbox:
                existing.bbox_xmin = primary_bbox.get("xmin")
                existing.bbox_ymin = primary_bbox.get("ymin")
                existing.bbox_xmax = primary_bbox.get("xmax")
                existing.bbox_ymax = primary_bbox.get("ymax")
        else:
            detection = DetectionResult(
                scan_id=scan_id,
                object_name=obj_name,
                count=count,
                confidence=confidence,
                bounding_box=json.dumps(bboxes),
                bbox_xmin=primary_bbox.get("xmin") if primary_bbox else None,
                bbox_ymin=primary_bbox.get("ymin") if primary_bbox else None,
                bbox_xmax=primary_bbox.get("xmax") if primary_bbox else None,
                bbox_ymax=primary_bbox.get("ymax") if primary_bbox else None,
                ai_count=ai_count,
                final_count=count,
                is_manually_corrected=1 if is_corrected else 0,
                verified=1 if result.get("verified") else 0,
            )
            db.add(detection)

    db_scan.total_objects_detected = sum(object_counts.values())
    db_scan.avg_confidence = total_confidence / processed_count if processed_count else 0.0
    db_scan.trust_score = min(100.0, (db_scan.avg_confidence * 100) + 20.0)
    db_scan.status = ScanStatus.COMPLETED
    db_scan.processed_at = datetime.utcnow()

    location = db.query(Location).filter(Location.id == db_scan.location_id).first()
    if location:
        location.total_items = db_scan.total_objects_detected
        location.is_scanned = 1
        location.scan_count += 1
        location.last_scanned_at = datetime.utcnow()

    project = db.query(Project).filter(Project.id == project_id).first()
    if project:
        total_locs = db.query(Location).filter(Location.project_id == project_id).count()
        completed_locs = db.query(Location).filter(
            Location.project_id == project_id, Location.is_scanned == 1
        ).count()
        project.total_locations = total_locs
        project.completed_locations = completed_locs

    audit = AuditHistory(
        project_id=project_id,
        action="scan_completed",
        description=f"Scan #{scan_id} saved for location '{location.name if location else 'Unknown'}' with {db_scan.total_objects_detected} objects detected.",
        user_id=user_id,
        extra_data=json.dumps({
            "scan_id": scan_id,
            "total_objects": db_scan.total_objects_detected,
            "results": final_results,
        }),
    )
    db.add(audit)

    db.commit()
    db.refresh(db_scan)
    return get_scan_results(db, scan_id, project_id, user_id)


def get_scan_results(db: Session, scan_id: int, project_id: int, user_id: int) -> Optional[Dict]:
    db_scan = get_scan(db, scan_id, project_id, user_id)
    if not db_scan:
        return None

    location = db.query(Location).filter(Location.id == db_scan.location_id).first()
    results = db.query(DetectionResult).filter(DetectionResult.scan_id == scan_id).all()

    objects = []
    for result in results:
        bbox = []
        if result.bounding_box:
            try:
                bbox = json.loads(result.bounding_box)
            except (json.JSONDecodeError, TypeError):
                bbox = []
        objects.append({
            "id": result.id,
            "object_name": result.object_name,
            "count": result.count,
            "confidence": result.confidence,
            "is_manually_corrected": bool(result.is_manually_corrected),
            "ai_count": result.ai_count,
            "final_count": result.final_count or result.count,
            "verified": bool(result.verified),
            "bounding_boxes": bbox,
            "bbox": {
                "xmin": result.bbox_xmin,
                "ymin": result.bbox_ymin,
                "xmax": result.bbox_xmax,
                "ymax": result.bbox_ymax,
            } if result.bbox_xmin is not None else None,
        })

    return {
        "scan_id": db_scan.id,
        "location_name": location.name if location else "Unknown",
        "status": db_scan.status.value,
        "total_objects_detected": db_scan.total_objects_detected,
        "avg_confidence": db_scan.avg_confidence,
        "trust_score": db_scan.trust_score,
        "objects": objects,
        "processed_at": db_scan.processed_at.isoformat() if db_scan.processed_at else None,
        "detection_provider": db_scan.detection_provider,
        "model": db_scan.model,
    }
