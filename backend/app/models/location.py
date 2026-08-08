from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Boolean, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Location(Base):
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    description = Column(String(500))
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    is_scanned = Column(Integer, default=0, nullable=False)
    scan_count = Column(Integer, default=0, nullable=False)
    total_items = Column(Integer, default=0, nullable=False)
    last_scanned_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    project = relationship("Project", back_populates="locations")
    scans = relationship("Scan", back_populates="location", cascade="all, delete-orphan")