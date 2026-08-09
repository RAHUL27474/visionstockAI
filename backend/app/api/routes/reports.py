from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.excel_service import generate_project_excel
from app.services.scan_service import get_scans
from app.utils.dependencies import get_current_user_id
from app.models.location import Location

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/project/{project_id}/download")
def download_project_excel(project_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    result = generate_project_excel(db, project_id, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found or no data to export")
    buffer, filename = result
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/project/{project_id}/history")
def get_project_history(project_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    from app.models.project import Project
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    scans = get_scans(db, project_id)
    history = []
    for scan in scans:
        location = db.query(Location).filter(Location.id == scan.location_id).first()
        history.append({
            "scan_id": scan.id,
            "location_name": location.name if location else "Unknown",
            "status": scan.status.value,
            "total_objects": scan.total_objects_detected,
            "avg_confidence": scan.avg_confidence,
            "trust_score": scan.trust_score,
            "created_at": scan.created_at.isoformat() if scan.created_at else None,
            "processed_at": scan.processed_at.isoformat() if scan.processed_at else None,
        })
    return {"project_id": project_id, "history": history}
