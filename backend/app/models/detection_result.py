from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Float, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class DetectionResult(Base):
    __tablename__ = "detection_results"

    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(Integer, ForeignKey("scans.id"), nullable=False)
    object_name = Column(String(200), nullable=False)
    count = Column(Integer, default=1, nullable=False)
    confidence = Column(Float, nullable=False)
    bounding_box = Column(Text)
    bbox_xmin = Column(Integer, nullable=True)
    bbox_ymin = Column(Integer, nullable=True)
    bbox_xmax = Column(Integer, nullable=True)
    bbox_ymax = Column(Integer, nullable=True)
    ai_count = Column(Integer, default=0, nullable=False)
    final_count = Column(Integer, default=0, nullable=False)
    is_manually_corrected = Column(Integer, default=0, nullable=False)
    verified = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    scan = relationship("Scan", back_populates="detection_results")