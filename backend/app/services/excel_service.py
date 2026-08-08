from sqlalchemy.orm import Session
from app.models.location import Location
from app.models.scan import Scan, ScanStatus
from app.models.detection_result import DetectionResult
from app.models.project import Project
from typing import List, Dict, Any, Optional
import pandas as pd
from datetime import datetime
import json
import os
from app.core.config import settings


def _get_latest_scan_per_location(db: Session, project_id: int) -> Dict[int, Optional[Scan]]:
    latest = {}
    locations = db.query(Location).filter(Location.project_id == project_id).all()
    for location in locations:
        scan = (
            db.query(Scan)
            .filter(
                Scan.location_id == location.id,
                Scan.status == ScanStatus.COMPLETED,
            )
            .order_by(Scan.created_at.desc())
            .first()
        )
        latest[location.id] = scan
    return latest


def _get_latest_counts(db: Session, scan: Scan) -> Dict[str, int]:
    counts = {}
    results = db.query(DetectionResult).filter(DetectionResult.scan_id == scan.id).all()
    for r in results:
        counts[r.object_name] = counts.get(r.object_name, 0) + r.count
    return counts


def _collect_all_object_names(db: Session, project_id: int) -> List[str]:
    scan_ids = (
        db.query(Scan.id)
        .filter(Scan.project_id == project_id, Scan.status == ScanStatus.COMPLETED)
        .subquery()
    )
    results = db.query(DetectionResult.object_name).filter(DetectionResult.scan_id.in_(scan_ids)).distinct().all()
    names = sorted([r[0] for r in results])
    if not names:
        project = db.query(Project).filter(Project.id == project_id).first()
        if project:
            try:
                cats = json.loads(project.asset_categories) if project.asset_categories else []
                names = sorted(cats)
            except (json.JSONDecodeError, TypeError):
                pass
    return names


def _build_inventory_sheet(db: Session, project: Project, project_id: int) -> pd.DataFrame:
    locations = db.query(Location).filter(Location.project_id == project_id).order_by(Location.created_at.asc()).all()
    latest_scans = _get_latest_scan_per_location(db, project_id)
    object_names = _collect_all_object_names(db, project_id)

    columns = ["Location", "Last Updated"] + object_names
    rows = []
    for location in locations:
        latest = latest_scans.get(location.id)
        counts = _get_latest_counts(db, latest) if latest else {}
        last_updated = location.last_scanned_at.strftime("%Y-%m-%d %H:%M") if location.last_scanned_at else ""
        row = {"Location": location.name, "Last Updated": last_updated}
        for obj_name in object_names:
            row[obj_name] = counts.get(obj_name, 0)
        rows.append(row)

    df = pd.DataFrame(rows, columns=columns)
    if df.empty:
        df = pd.DataFrame(columns=columns)
    return df


def _build_changes_sheet(db: Session, project_id: int) -> pd.DataFrame:
    latest_scans = _get_latest_scan_per_location(db, project_id)
    rows = []
    for location in db.query(Location).filter(Location.project_id == project_id).order_by(Location.created_at.asc()).all():
        scans = (
            db.query(Scan)
            .filter(Scan.location_id == location.id, Scan.status == ScanStatus.COMPLETED)
            .order_by(Scan.created_at.asc())
            .all()
        )
        if len(scans) < 2:
            continue
        prev = scans[-2]
        curr = scans[-1]
        prev_counts = _get_latest_counts(db, prev)
        curr_counts = _get_latest_counts(db, curr)
        all_objs = sorted(set(list(prev_counts.keys()) + list(curr_counts.keys())))
        for obj in all_objs:
            prev_count = prev_counts.get(obj, 0)
            curr_count = curr_counts.get(obj, 0)
            change = curr_count - prev_count
            rows.append({
                "Location": location.name,
                "Object": obj,
                "Previous Count": prev_count,
                "Current Count": curr_count,
                "Change": change,
                "Previous Scan": prev.created_at.strftime("%Y-%m-%d %H:%M") if prev.created_at else "",
                "Current Scan": curr.created_at.strftime("%Y-%m-%d %H:%M") if curr.created_at else "",
            })

    if rows:
        df = pd.DataFrame(rows)
    else:
        df = pd.DataFrame(columns=["Location", "Object", "Previous Count", "Current Count", "Change", "Previous Scan", "Current Scan"])
    return df


def _build_summary_sheet(db: Session, project: Project, project_id: int) -> pd.DataFrame:
    latest_scans = _get_latest_scan_per_location(db, project_id)
    object_names = _collect_all_object_names(db, project_id)
    locations = db.query(Location).filter(Location.project_id == project_id).all()

    total_locations = len(locations)
    completed_locations = sum(1 for l in locations if l.is_scanned == 1)
    total_scans = db.query(Scan).filter(Scan.project_id == project_id).count()
    latest_scan_count = sum(1 for loc in locations if latest_scans.get(loc.id) is not None)

    total_objects = 0
    for location in locations:
        latest = latest_scans.get(location.id)
        if latest:
            counts = _get_latest_counts(db, latest)
            total_objects += sum(counts.values())

    latest_scans_list = []
    for location in locations:
        latest = latest_scans.get(location.id)
        if latest:
            latest_scans_list.append(latest.created_at)

    last_activity = max(latest_scans_list).strftime("%Y-%m-%d %H:%M") if latest_scans_list else "Never"

    rows = [
        {"Metric": "Project Name", "Value": project.name},
        {"Metric": "Description", "Value": project.description or "N/A"},
        {"Metric": "Total Locations", "Value": total_locations},
        {"Metric": "Completed Locations", "Value": completed_locations},
        {"Metric": "Locations with Scans", "Value": latest_scan_count},
        {"Metric": "Total Scans", "Value": total_scans},
        {"Metric": "Total Objects (latest)", "Value": total_objects},
        {"Metric": "Asset Categories", "Value": ", ".join(object_names) if object_names else "N/A"},
        {"Metric": "Last Activity", "Value": last_activity},
        {"Metric": "Created", "Value": project.created_at.strftime("%Y-%m-%d %H:%M") if project.created_at else ""},
        {"Metric": "Last Updated", "Value": project.updated_at.strftime("%Y-%m-%d %H:%M") if project.updated_at else ""},
    ]
    return pd.DataFrame(rows, columns=["Metric", "Value"])


def generate_project_excel(db: Session, project_id: int, user_id: int) -> Optional[str]:
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user_id).first()
    if not project:
        return None

    locations = db.query(Location).filter(Location.project_id == project_id).all()
    if not locations:
        return None

    inventory_df = _build_inventory_sheet(db, project, project_id)
    changes_df = _build_changes_sheet(db, project_id)
    summary_df = _build_summary_sheet(db, project, project_id)

    os.makedirs(settings.export_dir, exist_ok=True)
    filename = f"project_{project_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    filepath = os.path.join(settings.EXPORT_DIR, filename)

    with pd.ExcelWriter(filepath, engine="openpyxl") as writer:
        inventory_df.to_excel(writer, sheet_name="Inventory", index=False)
        changes_df.to_excel(writer, sheet_name="Changes", index=False)
        summary_df.to_excel(writer, sheet_name="Summary", index=False)

    project.excel_file_path = filepath
    db.commit()
    db.refresh(project)

    return filepath
