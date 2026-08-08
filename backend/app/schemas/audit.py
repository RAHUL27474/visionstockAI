from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, Dict, Any


class AuditHistoryBase(BaseModel):
    action: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    extra_data: Optional[Dict[str, Any]] = None


class AuditHistoryCreate(AuditHistoryBase):
    project_id: int


class AuditHistoryResponse(AuditHistoryBase):
    id: int
    project_id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class DashboardStats(BaseModel):
    total_projects: int
    total_locations: int
    total_scans: int
    total_objects_detected: int
    recent_projects: list
    pinned_projects: list
    recent_activity: list