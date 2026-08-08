from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.project_service import get_project_stats, get_projects
from app.models.audit_history import AuditHistory
from app.models.location import Location
from app.models.scan import Scan
from app.schemas.project import ProjectStats
from app.utils.dependencies import get_current_user_id
import json

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=ProjectStats)
def get_dashboard_stats(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    stats = get_project_stats(db, user_id)
    return stats


@router.get("/recent-projects")
def get_recent_projects(limit: int = Query(5, ge=1, le=20), user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    projects = get_projects(db, user_id, skip=0, limit=limit)
    return {
        "projects": [
            {
                "id": p.id,
                "name": p.name,
                "description": p.description,
                "icon": p.icon or "FolderOpen",
                "asset_categories": json.loads(p.asset_categories) if p.asset_categories else [],
                "status": p.status.value,
                "total_locations": p.total_locations,
                "completed_locations": p.completed_locations,
                "updated_at": p.updated_at.isoformat() if p.updated_at else None,
            }
            for p in projects
        ]
    }


@router.get("/recent-activity")
def get_recent_activity(limit: int = Query(10, ge=1, le=50), user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    activities = db.query(AuditHistory).filter(AuditHistory.user_id == user_id).order_by(AuditHistory.created_at.desc()).limit(limit).all()
    return {
        "activities": [
            {
                "id": a.id,
                "action": a.action,
                "description": a.description,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in activities
        ]
    }


@router.get("/recent-projects/{project_id}")
def get_recent_project_detail(project_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    from app.models.project import Project
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user_id).first()
    if not project:
        return {"project": None}
    return {
        "project": {
            "id": project.id,
            "name": project.name,
            "description": project.description,
            "icon": project.icon or "FolderOpen",
            "asset_categories": json.loads(project.asset_categories) if project.asset_categories else [],
            "status": project.status.value,
            "total_locations": project.total_locations,
            "completed_locations": project.completed_locations,
            "created_at": project.created_at.isoformat() if project.created_at else None,
            "updated_at": project.updated_at.isoformat() if project.updated_at else None,
        }
    }
