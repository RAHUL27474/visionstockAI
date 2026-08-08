from sqlalchemy.orm import Session
from app.models.project import Project, ProjectStatus
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectStats
from app.models.location import Location
from app.models.scan import Scan
from typing import List, Optional
import json


def _get_asset_categories(project: Project) -> List[str]:
    try:
        if project.asset_categories:
            return json.loads(project.asset_categories)
        return []
    except (json.JSONDecodeError, TypeError):
        return []


def _set_asset_categories(project: Project, categories: Optional[List[str]]) -> None:
    if categories is not None:
        project.asset_categories = json.dumps(categories if isinstance(categories, list) else [])


def get_project(db: Session, project_id: int, user_id: int) -> Optional[Project]:
    return db.query(Project).filter(Project.id == project_id, Project.owner_id == user_id).first()


def get_project_with_categories(db: Session, project_id: int, user_id: int) -> Optional[Project]:
    project = get_project(db, project_id, user_id)
    if project:
        project.asset_categories_parsed = _get_asset_categories(project)
    return project


def get_projects(db: Session, user_id: int, skip: int = 0, limit: int = 50) -> List[Project]:
    return db.query(Project).filter(Project.owner_id == user_id).order_by(Project.updated_at.desc()).offset(skip).limit(limit).all()


def get_pinned_projects(db: Session, user_id: int) -> List[Project]:
    return db.query(Project).filter(Project.owner_id == user_id, Project.is_pinned == 1).order_by(Project.updated_at.desc()).all()


def create_project(db: Session, project: ProjectCreate, user_id: int) -> Project:
    db_project = Project(
        name=project.name,
        description=project.description,
        icon=project.icon or "FolderOpen",
        asset_categories=json.dumps(project.asset_categories or []),
        status=ProjectStatus.IN_PROGRESS,
        owner_id=user_id,
    )
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    return db_project


def update_project(db: Session, project_id: int, user_id: int, project_update: ProjectUpdate) -> Optional[Project]:
    db_project = get_project(db, project_id, user_id)
    if not db_project:
        return None
    update_data = project_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "asset_categories":
            _set_asset_categories(db_project, value)
        else:
            setattr(db_project, field, value)
    db.commit()
    db.refresh(db_project)
    return db_project


def delete_project(db: Session, project_id: int, user_id: int) -> bool:
    db_project = get_project(db, project_id, user_id)
    if not db_project:
        return False
    db.delete(db_project)
    db.commit()
    return True


def toggle_pin_project(db: Session, project_id: int, user_id: int) -> Optional[Project]:
    db_project = get_project(db, project_id, user_id)
    if not db_project:
        return None
    db_project.is_pinned = 1 if db_project.is_pinned == 0 else 0
    db.commit()
    db.refresh(db_project)
    return db_project


def duplicate_project(db: Session, project_id: int, user_id: int) -> Optional[Project]:
    original = get_project(db, project_id, user_id)
    if not original:
        return None
    new_project = Project(
        name=f"{original.name} (Copy)",
        description=original.description,
        icon=original.icon or "FolderOpen",
        asset_categories=original.asset_categories,
        status=ProjectStatus.IN_PROGRESS,
        owner_id=user_id,
        is_pinned=0,
        total_locations=0,
        completed_locations=0,
    )
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return new_project


def get_project_stats(db: Session, user_id: int) -> ProjectStats:
    total_projects = db.query(Project).filter(Project.owner_id == user_id).count()
    total_locations = db.query(Location).join(Project).filter(Project.owner_id == user_id).count()
    total_scans = db.query(Scan).join(Project).filter(Project.owner_id == user_id).count()
    total_objects_detected = db.query(Scan).join(Project).filter(Project.owner_id == user_id).with_entities(
        Scan.total_objects_detected
    ).all()
    avg_trust_score = db.query(Scan).join(Project).filter(Project.owner_id == user_id).with_entities(
        Scan.trust_score
    ).all()
    completed_locations = db.query(Location).join(Project).filter(
        Project.owner_id == user_id, Location.is_scanned == 1
    ).count()

    avg_trust = 0.0
    if avg_trust_score:
        avg_trust = sum([s[0] for s in avg_trust_score if s[0]]) / len(avg_trust_score) if avg_trust_score else 0.0

    total_objects = sum([s[0] for s in total_objects_detected if s[0]]) if total_objects_detected else 0

    return ProjectStats(
        total_projects=total_projects,
        total_locations=total_locations,
        total_scans=total_scans,
        total_objects_detected=total_objects,
        avg_trust_score=avg_trust,
        completed_locations=completed_locations,
    )