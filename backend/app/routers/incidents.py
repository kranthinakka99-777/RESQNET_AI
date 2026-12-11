from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi import Query
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models import Incident, User
from app.schemas.api import IncidentCreate, IncidentListOut, IncidentOut, IncidentPatch

router = APIRouter(prefix="/incidents", tags=["incidents"])


def incident_output(incident: Incident) -> IncidentOut:
    return IncidentOut(
        id=incident.id,
        title=incident.title,
        location=incident.location,
        latitude=incident.latitude,
        longitude=incident.longitude,
        category=incident.category,
        priority=incident.priority,
        status=incident.status,
        assignedUnits=[resource.name for resource in incident.assigned_resources],
        updated=incident.updated_at.isoformat(),
        description=incident.description,
        reporter=incident.reporter.name if incident.reporter else incident.reporter_name,
        isSimulated=incident.is_simulated,
    )


def visible_incident(db: Session, incident_id: str, user: User) -> Incident:
    incident = db.scalar(
        select(Incident)
        .options(selectinload(Incident.assigned_resources), selectinload(Incident.reporter))
        .where(Incident.id == incident_id)
    )
    if incident is None or (user.role == "citizen" and incident.reporter_user_id != user.id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")
    return incident


@router.get("", response_model=IncidentListOut)
def list_incidents(
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> IncidentListOut:
    query = select(Incident).options(selectinload(Incident.assigned_resources), selectinload(Incident.reporter))
    if user.role == "citizen":
        query = query.where(Incident.reporter_user_id == user.id)
    if status_filter:
        query = query.where(Incident.status == status_filter)
    if priority:
        query = query.where(Incident.priority == priority)
    incidents = list(db.scalars(query.order_by(desc(Incident.created_at))))
    return IncidentListOut(items=[incident_output(incident) for incident in incidents], total=len(incidents))


@router.post("", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_incident(
    payload: IncidentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict:
    incident = Incident(
        title=f"{payload.category}, {payload.location}"[:240],
        description=payload.description,
        location=payload.location,
        latitude=payload.latitude,
        longitude=payload.longitude,
        category=payload.category,
        contact=payload.contact,
        reporter_user_id=user.id,
        reporter_name=user.name,
        is_simulated=payload.is_simulated,
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)
    return {"incident": incident_output(incident)}


@router.get("/{incident_id}", response_model=IncidentOut)
def get_incident(
    incident_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> IncidentOut:
    return incident_output(visible_incident(db, incident_id, user))


@router.patch("/{incident_id}", response_model=dict)
def update_incident(
    incident_id: str,
    payload: IncidentPatch,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("dispatcher", "admin")),
) -> dict:
    incident = visible_incident(db, incident_id, user)
    changes = payload.model_dump(exclude_unset=True, exclude={"unitIds"})
    for field, value in changes.items():
        setattr(incident, field, value)
    incident.updated_at = datetime.now(incident.updated_at.tzinfo)
    db.commit()
    db.refresh(incident)
    return {"incident": incident_output(visible_incident(db, incident.id, user))}


@router.delete("/{incident_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_incident(
    incident_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("dispatcher", "admin")),
) -> Response:
    incident = visible_incident(db, incident_id, user)
    db.delete(incident)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)