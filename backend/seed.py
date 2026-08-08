#!/usr/bin/env python3
"""
Seed script for VisionStock AI
Creates a demo user and sample projects for testing
"""
import sys
import os
import json
from datetime import datetime, timedelta
from sqlalchemy.orm import Session

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, engine, Base
from app.models import user, project, location, scan
from app.core.security import get_password_hash
from app.models.user import User, UserRole
from app.models.project import Project, ProjectStatus
from app.models.location import Location
from app.models.scan import Scan, ScanStatus


def seed_database():
    # Create tables
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()

    try:
        if db.query(User).filter(User.email == "demo@visionstock.ai").first():
            print("Demo user already exists. Skipping seed.")
            return

        demo_user = User(
            name="Demo User",
            email="demo@visionstock.ai",
            hashed_password=get_password_hash("demopassword123"),
            role=UserRole.USER,
            is_active=1,
        )
        db.add(demo_user)
        db.flush()

        project1 = Project(
            name="Office Asset Audit",
            description="Comprehensive audit of office assets across all floors",
            icon="FolderOpen",
            asset_categories=json.dumps(["Chair", "Table", "Monitor", "CPU", "Printer", "Fan"]),
            status=ProjectStatus.IN_PROGRESS,
            owner_id=demo_user.id,
            is_pinned=1,
            total_locations=4,
            completed_locations=2,
        )
        db.add(project1)
        db.flush()

        locations_data = [
            {"name": "Conference Room A", "description": "Main conference room on floor 1", "is_scanned": 1, "scan_count": 1, "total_items": 15},
            {"name": "Open Workspace", "description": "Open workspace area floor 2", "is_scanned": 0, "scan_count": 0, "total_items": 0},
            {"name": "Server Room", "description": "Server and network equipment room", "is_scanned": 1, "scan_count": 2, "total_items": 8},
            {"name": "Reception Area", "description": "Main reception and lobby", "is_scanned": 0, "scan_count": 0, "total_items": 0},
        ]

        created_locations = []
        for loc_data in locations_data:
            loc = Location(
                name=loc_data["name"],
                description=loc_data["description"],
                project_id=project1.id,
                is_scanned=loc_data["is_scanned"],
                scan_count=loc_data["scan_count"],
                total_items=loc_data["total_items"],
            )
            db.add(loc)
            db.flush()
            created_locations.append(loc)

        scan1 = Scan(
            project_id=project1.id,
            location_id=created_locations[0].id,
            status=ScanStatus.COMPLETED,
            image_count=5,
            total_objects_detected=15,
            avg_confidence=0.92,
            trust_score=88.5,
            processed_at=datetime.utcnow() - timedelta(days=2),
        )
        db.add(scan1)
        db.flush()

        scan2 = Scan(
            project_id=project1.id,
            location_id=created_locations[2].id,
            status=ScanStatus.COMPLETED,
            image_count=8,
            total_objects_detected=8,
            avg_confidence=0.95,
            trust_score=92.0,
            processed_at=datetime.utcnow() - timedelta(days=1),
        )
        db.add(scan2)

        project2 = Project(
            name="Warehouse Inventory",
            description="Monthly warehouse inventory check",
            icon="Warehouse",
            asset_categories=json.dumps(["Box", "Pallet", "Shelf", "Barcode Scanner"]),
            status=ProjectStatus.IN_PROGRESS,
            owner_id=demo_user.id,
            is_pinned=1,
            total_locations=3,
            completed_locations=1,
        )
        db.add(project2)
        db.flush()

        loc_names = ["Shelf A", "Shelf B", "Loading Dock"]
        for loc_name in loc_names:
            loc = Location(
                name=loc_name,
                description=f"Warehouse {loc_name}",
                project_id=project2.id,
                is_scanned=1 if loc_name == "Shelf A" else 0,
                scan_count=1 if loc_name == "Shelf A" else 0,
                total_items=25 if loc_name == "Shelf A" else 0,
            )
            db.add(loc)
            db.flush()

        db.commit()
        print("Database seeded successfully!")
        print("Demo user: demo@visionstock.ai / demopassword123")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()