from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
from app.models.scan import ScanStatus


class ScanBase(BaseModel):
    project_id: int
    location_id: int
    image_count: int = 0
    image_paths: Optional[str] = None
    detection_provider: Optional[str] = "mock"
    model: Optional[str] = None


class ScanCreate(ScanBase):
    pass


class ScanResponse(BaseModel):
    id: int
    project_id: int
    location_id: int
    status: ScanStatus
    image_count: int
    total_objects_detected: int
    avg_confidence: float
    trust_score: float
    error_message: Optional[str]
    processed_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    detection_provider: Optional[str] = "mock"
    model: Optional[str] = None

    class Config:
        from_attributes = True


class ScanListResponse(BaseModel):
    scans: List[ScanResponse]
    total: int


class ScanResultResponse(BaseModel):
    scan_id: int
    location_name: str
    status: ScanStatus
    total_objects_detected: int
    avg_confidence: float
    trust_score: float
    objects: List[dict]
    processed_at: Optional[datetime]
    detection_provider: Optional[str] = "mock"
    model: Optional[str] = None