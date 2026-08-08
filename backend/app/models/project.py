from sqlalchemy import Column, Integer, String, DateTime, Text, Boolean, ForeignKey, Float, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base


class ProjectStatus(str, enum.Enum):
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    NEEDS_REVIEW = "needs_review"
    ARCHIVED = "archived"


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text)
    icon = Column(String(500), default="FolderOpen", nullable=False)
    asset_categories = Column(Text, default="[]", nullable=False)
    status = Column(Enum(ProjectStatus), default=ProjectStatus.IN_PROGRESS, nullable=False)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    is_pinned = Column(Integer, default=0, nullable=False)
    total_locations = Column(Integer, default=0, nullable=False)
    completed_locations = Column(Integer, default=0, nullable=False)
    excel_file_path = Column(String(500))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    owner = relationship("User", back_populates="projects")
    locations = relationship("Location", back_populates="project", cascade="all, delete-orphan")
    scans = relationship("Scan", back_populates="project", cascade="all, delete-orphan")
    audit_histories = relationship("AuditHistory", back_populates="project", cascade="all, delete-orphan")