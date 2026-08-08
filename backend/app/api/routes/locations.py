from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.schemas.location import LocationCreate, LocationUpdate, LocationResponse
from app.services.location_service import (
    get_location, get_locations, create_location, update_location,
    delete_location, search_locations
)
from app.utils.dependencies import get_current_user_id

router = APIRouter(prefix="/projects/{project_id}/locations", tags=["locations"])


@router.get("/", response_model=List[LocationResponse])
def list_locations(
    project_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    search: Optional[str] = None,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    if search:
        locations = search_locations(db, project_id, user_id, search, skip=skip, limit=limit)
    else:
        locations = get_locations(db, project_id, user_id, skip=skip, limit=limit)
    return locations


@router.get("/{location_id}", response_model=LocationResponse)
def get_location_detail(project_id: int, location_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    location = get_location(db, location_id, project_id, user_id)
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
    return location


@router.post("/", response_model=LocationResponse, status_code=status.HTTP_201_CREATED)
def create_new_location(project_id: int, location_data: LocationCreate, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    location_data.project_id = project_id
    location = create_location(db, location_data, user_id)
    if not location:
        raise HTTPException(status_code=403, detail="Project not found or access denied")
    return location


@router.put("/{location_id}", response_model=LocationResponse)
def update_location_detail(project_id: int, location_id: int, location_data: LocationUpdate, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    location = update_location(db, location_id, project_id, user_id, location_data)
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
    return location


@router.delete("/{location_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_location_by_id(project_id: int, location_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    success = delete_location(db, location_id, project_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Location not found")
    return None
