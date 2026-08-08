from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from typing import Optional, List
import json
from app.models.project import ProjectStatus


class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    icon: Optional[str] = "FolderOpen"
    asset_categories: Optional[List[str]] = Field(default_factory=list)


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    icon: Optional[str] = None
    asset_categories: Optional[List[str]] = None
    status: Optional[ProjectStatus] = None
    is_pinned: Optional[bool] = None


class ProjectResponse(ProjectBase):
    id: int
    status: ProjectStatus
    owner_id: int
    is_pinned: bool
    total_locations: int
    completed_locations: int
    excel_file_path: Optional[str]
    created_at: datetime
    updated_at: datetime

    @field_validator("asset_categories", mode="before")
    @classmethod
    def parse_asset_categories(cls, v):
        if isinstance(v, str):
            try:
                return json.loads(v)
            except (json.JSONDecodeError, TypeError):
                return []
        return v or []

    class Config:
        from_attributes = True


class ProjectStats(BaseModel):
    total_projects: int
    total_locations: int
    total_scans: int
    total_objects_detected: int
    avg_trust_score: float
    completed_locations: int