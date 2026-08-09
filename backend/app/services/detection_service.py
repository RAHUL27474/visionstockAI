from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models.project import Project


class DetectionService(ABC):
    model: Optional[str] = None

    @abstractmethod
    def detect_objects(
        self,
        image_paths: List[str],
        asset_categories: List[str],
        model: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    def detect_for_scan(
        self,
        db: Session,
        scan_id: int,
        project_id: int,
        image_paths: List[str],
        model: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        pass
