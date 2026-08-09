from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form, Body
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import json
import uuid
from app.database import get_db
from app.models.scan import Scan
from app.schemas.scan import ScanCreate, ScanResponse, ScanListResponse, ScanResultResponse
from app.services.scan_service import (
    create_scan, get_scans, detect_scan, save_scan_results, get_scan_results,
    get_scan, update_scan_status,
)
from app.services.project_service import get_project
from app.services.storage_service import get_storage_service
from app.core.config import settings
from app.utils.dependencies import get_current_user_id

router = APIRouter(prefix="/scans", tags=["scans"])


@router.post("/", response_model=ScanResponse, status_code=status.HTTP_201_CREATED)
def create_new_scan(scan_data: ScanCreate, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    scan = create_scan(db, scan_data, user_id)
    if not scan:
        raise HTTPException(status_code=403, detail="Project or location not found")
    return scan


@router.get("/project/{project_id}", response_model=ScanListResponse)
def list_scans_by_project(
    project_id: int,
    location_id: Optional[int] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    if not get_project(db, project_id, user_id):
        raise HTTPException(status_code=404, detail="Project not found")
    scans = get_scans(db, project_id, location_id, skip=skip, limit=limit)
    return ScanListResponse(scans=scans, total=len(scans))


@router.get("/{scan_id}/results", response_model=ScanResultResponse)
def get_scan_detection_results(project_id: int, scan_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    results = get_scan_results(db, scan_id, project_id, user_id)
    if not results:
        raise HTTPException(status_code=404, detail="Scan not found")
    return results


@router.post("/{scan_id}/detect", response_model=ScanResultResponse)
def run_detection(
    project_id: int,
    scan_id: int,
    detection_provider: Optional[str] = Query(None),
    model: Optional[str] = Query(None),
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    try:
        results = detect_scan(db, scan_id, project_id, user_id, detection_provider=detection_provider, model=model)
        if not results:
            raise HTTPException(status_code=404, detail="Scan not found")
        return results
    except RuntimeError as exc:
        error_msg = str(exc)
        db_scan = get_scan(db, scan_id, project_id, user_id)
        if db_scan:
            update_scan_status(db, scan_id, project_id, user_id, "failed", error_msg)
        if "HF_TOKEN" in error_msg:
            raise HTTPException(status_code=500, detail="Detection service is not configured. Please set HF_TOKEN in backend environment.")
        if "huggingface_hub is not installed" in error_msg:
            raise HTTPException(status_code=500, detail="Detection client library is not installed on the server.")
        raise HTTPException(status_code=400, detail=error_msg)
    except Exception as exc:
        db_scan = get_scan(db, scan_id, project_id, user_id)
        if db_scan:
            update_scan_status(db, scan_id, project_id, user_id, "failed", str(exc))
        raise HTTPException(status_code=502, detail="Detection service is temporarily unavailable. Please try again.")


@router.post("/{scan_id}/save", response_model=ScanResultResponse)
def save_scan(
    project_id: int,
    scan_id: int,
    results: List[dict] = Body(...),
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    saved = save_scan_results(db, scan_id, project_id, user_id, results)
    if not saved:
        raise HTTPException(status_code=404, detail="Scan not found")
    return saved


@router.get("/{scan_id}/images", response_model=List[dict])
def get_scan_images(project_id: int, scan_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    scan = get_scan(db, scan_id, project_id, user_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    image_paths = []
    if scan.image_paths:
        try:
            image_paths = json.loads(scan.image_paths)
            if isinstance(image_paths, str):
                image_paths = [image_paths]
        except (json.JSONDecodeError, TypeError):
            image_paths = [scan.image_paths]

    storage = get_storage_service()
    items = []
    for storage_path in image_paths:
        if not storage_path or not isinstance(storage_path, str):
            continue
        if storage_path.startswith("http://") or storage_path.startswith("https://"):
            items.append({
                "path": storage_path,
                "filename": os.path.basename(storage_path),
                "url": storage_path,
            })
            continue
        normalized = storage_path.replace("\\", "/")
        if "/uploads/" in normalized:
            rel = normalized.split("/uploads/")[-1]
            items.append({
                "path": storage_path,
                "filename": os.path.basename(storage_path),
                "url": f"/uploads/{rel}",
            })
            continue
        try:
            signed_url = storage.get_signed_url(storage_path, expires_in=3600)
        except Exception:
            signed_url = ""
        items.append({
            "path": storage_path,
            "filename": os.path.basename(storage_path),
            "url": signed_url,
        })
    return items


@router.post("/{scan_id}/process", response_model=ScanResponse)
def process_scan(
    project_id: int,
    scan_id: int,
    results: str = Form(...),
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    scan = update_scan_status(db, scan_id, project_id, user_id, "processing")
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    try:
        detection_results = json.loads(results)
        result = save_detection_results(db, scan_id, project_id, detection_results, user_id)
        if result:
            scan_obj = get_scan(db, scan_id, project_id, user_id)
            return scan_obj
        raise HTTPException(status_code=500, detail="Failed to save detection results")
    except Exception as e:
        update_scan_status(db, scan_id, project_id, user_id, "failed", str(e))
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")


@router.post("/upload-images", status_code=status.HTTP_201_CREATED)
async def upload_images(
    project_id: int = Form(...),
    location_id: int = Form(...),
    scan_id: Optional[int] = Form(None),
    files: List[UploadFile] = File(...),
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    if not get_project(db, project_id, user_id):
        raise HTTPException(status_code=404, detail="Project not found")

    storage = get_storage_service()
    saved_paths: list[str] = []
    saved_urls: list[str] = []

    for file in files:
        content = await file.read()
        content_type = file.content_type or "application/octet-stream"
        if content_type not in {"image/jpeg", "image/png", "image/webp"}:
            content_type = "image/jpeg"

        target_scan_id = scan_id
        if target_scan_id is None:
            scan = (
                db.query(Scan)
                .filter(Scan.project_id == project_id, Scan.location_id == location_id)
                .order_by(Scan.created_at.desc())
                .first()
            )
            if scan:
                target_scan_id = scan.id

        try:
            storage_path = storage.upload_image(
                project_id=project_id,
                location_id=location_id,
                scan_id=target_scan_id or 0,
                filename=file.filename or "image.jpg",
                content=content,
                content_type=content_type,
            )
        except Exception as exc:
            raise HTTPException(status_code=500, detail="Unable to upload image. Please try again.") from exc

        try:
            signed_url = storage.get_signed_url(storage_path, expires_in=3600)
        except Exception:
            signed_url = ""

        saved_paths.append(storage_path)
        saved_urls.append(signed_url)

    return {"message": "Images uploaded successfully", "files": saved_paths, "urls": saved_urls, "count": len(saved_paths)}


@router.get("/provider/status")
def detection_provider_status(user_id: int = Depends(get_current_user_id)):
    provider = getattr(settings, "DETECTION_PROVIDER", "mock")
    return {
        "provider": provider,
        "model": getattr(settings, "HF_MODEL", None) if provider == "huggingface" else None,
        "confidence_threshold": getattr(settings, "HF_CONFIDENCE_THRESHOLD", 0.5) if provider == "huggingface" else None,
    }

