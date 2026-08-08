from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse, ProjectStats
from app.services.project_service import (
    get_project, get_projects, create_project, update_project, delete_project,
    toggle_pin_project, get_pinned_projects, get_project_stats, duplicate_project
)
from app.services.scan_service import get_scans, get_scan_results, get_scan
from app.services.excel_service import _collect_all_object_names, _get_latest_scan_per_location, _build_inventory_sheet, _get_latest_counts
from app.utils.dependencies import get_current_user_id
from app.models.scan import Scan

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("/", response_model=List[ProjectResponse])
def list_projects(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    projects = get_projects(db, user_id, skip=skip, limit=limit)
    return projects


@router.get("/pinned", response_model=List[ProjectResponse])
def list_pinned_projects(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    projects = get_pinned_projects(db, user_id)
    return projects


@router.get("/stats", response_model=ProjectStats)
def get_stats(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    stats = get_project_stats(db, user_id)
    return stats


@router.post("/", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_new_project(project_data: ProjectCreate, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    project = create_project(db, project_data, user_id)
    return project


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project_detail(project_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    project = get_project(db, project_id, user_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project_detail(project_id: int, project_data: ProjectUpdate, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    project = update_project(db, project_id, user_id, project_data)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project_by_id(project_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    success = delete_project(db, project_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.post("/{project_id}/pin", response_model=ProjectResponse)
def pin_project(project_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    project = toggle_pin_project(db, project_id, user_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/{project_id}/duplicate", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def duplicate_project_route(project_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    project = duplicate_project(db, project_id, user_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/{project_id}/inventory")
def get_project_inventory(project_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    project = get_project(db, project_id, user_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    object_names = _collect_all_object_names(db, project_id)
    latest_scans = _get_latest_scan_per_location(db, project_id)
    from app.models.location import Location
    locations = db.query(Location).filter(Location.project_id == project_id).order_by(Location.created_at.asc()).all()
    rows = []
    for location in locations:
        latest = latest_scans.get(location.id)
        if latest:
            counts = _get_latest_counts(db, latest)
        else:
            counts = {}
        row = {
            "id": location.id,
            "name": location.name,
            "description": location.description,
            "is_scanned": bool(location.is_scanned),
            "scan_count": location.scan_count,
            "total_items": location.total_items,
            "last_scanned_at": location.last_scanned_at.isoformat() if location.last_scanned_at else None,
        }
        for obj_name in object_names:
            row[obj_name] = counts.get(obj_name, 0)
        rows.append(row)
    return {"project_id": project_id, "object_names": object_names, "locations": rows}


@router.get("/{project_id}/recent-scan")
def get_project_recent_scan(project_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    project = get_project(db, project_id, user_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    latest_scan = (
        db.query(Scan)
        .filter(Scan.project_id == project_id, Scan.status == "completed")
        .order_by(Scan.created_at.desc())
        .first()
    )
    if not latest_scan:
        return {"scan": None}
    results = get_scan_results(db, latest_scan.id, project_id, user_id)
    return {"scan": results or None}
