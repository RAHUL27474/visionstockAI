from sqlalchemy.orm import Session
from app.models.location import Location
from app.models.project import Project
from app.schemas.location import LocationCreate, LocationUpdate
from typing import List, Optional


def get_location(db: Session, location_id: int, project_id: int, user_id: int) -> Optional[Location]:
    return db.query(Location).filter(
        Location.id == location_id,
        Location.project_id == project_id,
    ).join(Location.project).filter(
        Location.project.has(owner_id=user_id)
    ).first()


def _update_project_location_counts(db: Session, project_id: int):
    project = db.query(Project).filter(Project.id == project_id).first()
    if project:
        total = db.query(Location).filter(Location.project_id == project_id).count()
        completed = db.query(Location).filter(
            Location.project_id == project_id, Location.is_scanned == 1
        ).count()
        project.total_locations = total
        project.completed_locations = completed
        db.commit()
        db.refresh(project)


def get_locations(db: Session, project_id: int, user_id: int, skip: int = 0, limit: int = 100) -> List[Location]:
    return (
        db.query(Location)
        .join(Project)
        .filter(Location.project_id == project_id, Project.owner_id == user_id)
        .order_by(Location.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def create_location(db: Session, location: LocationCreate, user_id: int) -> Optional[Location]:
    project = db.query(Project).filter(Project.id == location.project_id, Project.owner_id == user_id).first()
    if not project:
        return None
    db_location = Location(
        name=location.name,
        description=location.description,
        project_id=location.project_id,
    )
    db.add(db_location)
    db.commit()
    db.refresh(db_location)
    _update_project_location_counts(db, location.project_id)
    return db_location


def update_location(db: Session, location_id: int, project_id: int, user_id: int, location_update: LocationUpdate) -> Optional[Location]:
    db_location = get_location(db, location_id, project_id, user_id)
    if not db_location:
        return None
    update_data = location_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_location, field, value)
    db.commit()
    db.refresh(db_location)
    _update_project_location_counts(db, project_id)
    return db_location


def delete_location(db: Session, location_id: int, project_id: int, user_id: int) -> bool:
    db_location = get_location(db, location_id, project_id, user_id)
    if not db_location:
        return False
    db.delete(db_location)
    db.commit()
    _update_project_location_counts(db, project_id)
    return True


def search_locations(db: Session, project_id: int, user_id: int, query: str, skip: int = 0, limit: int = 100) -> List[Location]:
    return (
        db.query(Location)
        .join(Project)
        .filter(
            Location.project_id == project_id,
            Project.owner_id == user_id,
            Location.name.ilike(f"%{query}%"),
        )
        .offset(skip)
        .limit(limit)
        .all()
    )
