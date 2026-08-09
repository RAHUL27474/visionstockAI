from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form, Body
from sqlalchemy.orm import Session
from typing import List, Optional
import aiofiles
import os
import json
from app.database import get_db
from app.schemas.scan import ScanCreate, ScanResponse, ScanListResponse, ScanResultResponse
from app.services.scan_service import (
    create_scan, get_scans, detect_scan, save_scan_results, get_scan_results,
    get_scan, update_scan_status,
)
from app.services.project_service import get_project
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
    rel_paths = []
    for p in image_paths:
        try:
            rel = os.path.relpath(p, settings.upload_dir)
            rel_paths.append(rel.replace(os.sep, '/'))
        except ValueError:
            rel_paths.append(os.path.basename(p))
    return [{"path": p, "filename": os.path.basename(p), "url": f"/uploads/{rp}"} for p, rp in zip(image_paths, rel_paths)]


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
    files: List[UploadFile] = File(...),
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    if not get_project(db, project_id, user_id):
        raise HTTPException(status_code=404, detail="Project not found")

    upload_dir = os.path.join(settings.upload_dir, f"project_{project_id}", f"location_{location_id}")
    os.makedirs(upload_dir, exist_ok=True)

    saved_files = []
    for file in files:
        file_path = os.path.join(upload_dir, file.filename)
        async with aiofiles.open(file_path, 'wb') as f:
            content = await file.read()
            await f.write(content)
        saved_files.append(file_path)

    return {"message": "Images uploaded successfully", "files": saved_files, "count": len(saved_files)}


@router.get("/provider/status")
def detection_provider_status(user_id: int = Depends(get_current_user_id)):
    provider = getattr(settings, "DETECTION_PROVIDER", "mock")
    return {
        "provider": provider,
        "model": getattr(settings, "HF_MODEL", None) if provider == "huggingface" else None,
        "confidence_threshold": getattr(settings, "HF_CONFIDENCE_THRESHOLD", 0.5) if provider == "huggingface" else None,
    }

