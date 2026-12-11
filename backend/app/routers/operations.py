from datetime import date, datetime, time, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.agents.classification_agent import classify_incident
from app.agents.resource_coordination_agent import recommend_resources
from app.agents.route_intelligence_agent import assess_route
from app.agents.workflow import analyze_incident
from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models import Incident, ResourceUnit, RoadBlock, User
from app.schemas.api import AIAnalysisOut, AIAnalysisRequest, AnalyticsOut, ResourcePatch, RouteListOut

router = APIRouter(tags=["operations"])

AGENT_FIELDS = {
    "classification": ("Classification", "classification"),
    "duplicate-detection": ("Duplicate detection", "possible_duplicates"),
    "priority-assessment": ("Priority assessment", "priority"),
    "resource-coordination": ("Resource coordination", "recommended_resource_ids"),
    "route-intelligence": ("Route intelligence", "route_assessment"),
    "situation-reporting": ("Situation reporting", "situation_summary"),
}


class AgentRunRequest(BaseModel):
    incidentId: str = Field(min_length=1, max_length=24)


def _resource_output(resource: ResourceUnit) -> dict:
    return {
        "id": resource.id,
        "name": resource.name,
        "type": resource.type,
        "location": resource.location,
        "assignment": resource.incident_id or "Available",
        "status": resource.status,
        "incidentId": resource.incident_id,
        "latitude": resource.latitude,
        "longitude": resource.longitude,
        "isSimulated": resource.is_simulated,
    }


@router.get("/resources")
def list_resources(db: Session = Depends(get_db), _user: User = Depends(get_current_user)) -> dict:
    resources = list(db.scalars(select(ResourceUnit).order_by(ResourceUnit.name)))
    return {"items": [_resource_output(resource) for resource in resources], "total": len(resources)}


@router.patch("/resources/{unit_id}")
def update_resource(
    unit_id: str,
    payload: ResourcePatch,
    db: Session = Depends(get_db),
    _user: User = Depends(require_roles("dispatcher", "admin")),
) -> dict:
    resource = db.get(ResourceUnit, unit_id)
    if resource is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource unit not found.")
    changes = payload.model_dump(exclude_unset=True)
    if "status" in changes:
        resource.status = changes["status"]
    if "incidentId" in changes:
        resource.incident_id = changes["incidentId"]
    db.commit()
    db.refresh(resource)
    return {"unit": _resource_output(resource)}


def _analysis_context(db: Session, payload: AIAnalysisRequest, user: User, exclude_incident_id: str | None = None) -> dict:
    existing_query = select(Incident).where(Incident.id != exclude_incident_id) if exclude_incident_id else select(Incident)
    if user.role == "citizen":
        existing_query = existing_query.where(Incident.reporter_user_id == user.id)
    existing = list(db.scalars(existing_query.order_by(desc(Incident.created_at)).limit(200)))
    resources = [] if user.role == "citizen" else list(db.scalars(select(ResourceUnit)))
    road_blocks = list(db.scalars(select(RoadBlock).where(RoadBlock.status == "Reported")))
    return analyze_incident({
        "category": payload.category,
        "description": payload.description,
        "location": payload.location,
        "latitude": payload.latitude,
        "longitude": payload.longitude,
        "existing_incidents": [{"id": item.id, "description": item.description, "location": item.location} for item in existing],
        "resources": [{"id": item.id, "name": item.name, "type": item.type, "status": item.status} for item in resources],
        "road_blocks": [{"location": item.location, "description": item.description, "status": item.status} for item in road_blocks],
    })


def _analysis_output(state: dict) -> AIAnalysisOut:
    return AIAnalysisOut(
        classification=state["classification"],
        priority=state["priority"],
        priorityScore=state["priority_score"],
        explanation=state["priority_explanation"],
        possibleDuplicates=state["possible_duplicates"],
        recommendedResourceIds=state["recommended_resource_ids"],
        routeAssessment=state["route_assessment"],
        hazards=state["route_hazards"],
        situationSummary=state["situation_summary"],
        aiProvider=state["ai_provider"],
        requiresHumanReview=True,
    )


def _incident_for_user(db: Session, incident_id: str, user: User) -> Incident:
    incident = db.get(Incident, incident_id)
    if incident is None or (user.role == "citizen" and incident.reporter_user_id != user.id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")
    return incident


@router.get("/ai/agents")
def list_agents(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict:
    query = select(Incident).where(Incident.analysis.is_not(None))
    if user.role == "citizen":
        query = query.where(Incident.reporter_user_id == user.id)
    latest = db.scalar(query.order_by(desc(Incident.updated_at)).limit(1))
    analysis = latest.analysis if latest else None
    agents = []
    for agent_id, (name, output_key) in AGENT_FIELDS.items():
        value = analysis.get(output_key) if analysis else None
        if isinstance(value, list):
            latest_output = f"{len(value)} result(s)" if value else "No matches found."
        elif value:
            latest_output = str(value)
        else:
            latest_output = "No assessment run yet."
        agents.append({"id": agent_id, "name": name, "latestOutput": latest_output, "state": "Complete" if analysis else "Review"})
    return {"agents": agents}


@router.post("/ai/analyze", response_model=AIAnalysisOut)
def analyze_report(
    payload: AIAnalysisRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> AIAnalysisOut:
    incident = _incident_for_user(db, payload.incidentId, user) if payload.incidentId else None
    state = _analysis_context(db, payload, user, incident.id if incident else None)
    result = _analysis_output(state)
    if incident:
        incident.analysis = result.model_dump()
        db.commit()
    return result


@router.post("/ai/agents/{agent_id}/run")
def run_agent(
    agent_id: str,
    payload: AgentRunRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict:
    if agent_id not in AGENT_FIELDS:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="AI agent not found.")
    incident = _incident_for_user(db, payload.incidentId, user)
    request = AIAnalysisRequest(
        incidentId=incident.id,
        category=incident.category,
        description=incident.description,
        location=incident.location,
        latitude=incident.latitude,
        longitude=incident.longitude,
    )
    state = _analysis_context(db, request, user, incident.id)
    result = _analysis_output(state)
    incident.analysis = result.model_dump()
    db.commit()

    _, output_key = AGENT_FIELDS[agent_id]
    value = state.get(output_key)
    if agent_id == "duplicate-detection":
        evidence = [f"{item['id']} similarity score {item['score']:.2f}" for item in value]
        assessment = "Potential similar incidents were found." if evidence else "No similar incidents were found."
        confidence = max((item["score"] for item in value), default=None)
    elif agent_id == "resource-coordination":
        evidence = [f"Recommended available resource {resource_id}" for resource_id in value]
        assessment = "Available resources were evaluated." if evidence else "No available resource matched this incident."
        confidence = None
    elif agent_id == "priority-assessment":
        evidence = list(state["priority_explanation"])
        assessment = f"Suggested priority: {state['priority']} (score {state['priority_score']}/100)."
        confidence = None
    elif agent_id == "classification":
        evidence = [state["classification_reason"]]
        assessment = f"Classified as {state['classification']}."
        confidence = None
    elif agent_id == "route-intelligence":
        evidence = list(state["route_hazards"])
        assessment = state["route_assessment"]
        confidence = None
    else:
        evidence = [state["situation_summary"]]
        assessment = state["situation_summary"]
        confidence = None
    return {"assessment": assessment, "confidence": confidence, "evidence": evidence}


@router.get("/routes/recommendations")
def route_recommendations(
    incident_id: str | None = Query(default=None, alias="incidentId"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> RouteListOut:
    if incident_id:
        incidents = [_incident_for_user(db, incident_id, user)]
    else:
        query = select(Incident).where(Incident.status != "Resolved").order_by(desc(Incident.created_at))
        if user.role == "citizen":
            query = query.where(Incident.reporter_user_id == user.id)
        incidents = list(db.scalars(query))

    resources = list(db.scalars(select(ResourceUnit).where(ResourceUnit.status == "Available")))
    road_blocks = list(db.scalars(select(RoadBlock).where(RoadBlock.status == "Reported")))
    resource_context = [{"id": unit.id, "name": unit.name, "type": unit.type, "status": unit.status} for unit in resources]
    block_context = [{"location": block.location, "description": block.description, "status": block.status} for block in road_blocks]
    recommendations = []
    for incident in incidents:
        classification = classify_incident({"category": incident.category, "description": incident.description})
        coordination = recommend_resources({"classification": classification["classification"], "resources": resource_context})
        route = assess_route({"latitude": incident.latitude, "road_blocks": block_context})
        units_by_id = {unit.id: unit for unit in resources}
        hazard = "; ".join(route["route_hazards"]) if route["route_hazards"] else "No reported road blocks; verify the route manually."
        for resource_id in coordination["recommended_resource_ids"]:
            unit = units_by_id[resource_id]
            recommendations.append({
                "unit": unit.name,
                "destination": incident.location,
                "origin": unit.location,
                "eta": None,
                "route": route["route_assessment"],
                "hazard": hazard,
                "status": "Caution",
            })
    return RouteListOut(recommendations=recommendations)


def _count_incidents(db: Session, start: datetime, end: datetime, resolved_only: bool = False) -> int:
    timestamp = Incident.updated_at if resolved_only else Incident.created_at
    conditions = [timestamp >= start, timestamp <= end]
    if resolved_only:
        conditions.append(Incident.status == "Resolved")
    return int(db.scalar(select(func.count()).select_from(Incident).where(*conditions)) or 0)


def _measure(name: str, current: int, previous: int) -> dict:
    direction = "Higher volume" if current > previous else "Lower volume" if current < previous else "No change"
    return {
        "name": name,
        "current": str(current),
        "previous": str(previous),
        "direction": direction,
        "currentValue": current,
        "previousValue": previous,
        "scale": max(current, previous, 1),
    }


@router.get("/analytics/summary", response_model=AnalyticsOut)
def analytics_summary(
    from_date: date | None = Query(default=None, alias="from"),
    to_date: date | None = Query(default=None, alias="to"),
    db: Session = Depends(get_db),
    _user: User = Depends(require_roles("dispatcher", "admin")),
) -> AnalyticsOut:
    today = datetime.now(timezone.utc).date()
    end_date = to_date or today
    start_date = from_date or (end_date - timedelta(days=29))
    if start_date > end_date:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="The from date must not be after the to date.")
    start = datetime.combine(start_date, time.min, tzinfo=timezone.utc)
    end = datetime.combine(end_date, time.max, tzinfo=timezone.utc)
    duration = end - start + timedelta(microseconds=1)
    previous_start = start - duration
    previous_end = start - timedelta(microseconds=1)
    measures = [
        _measure("Incidents reported", _count_incidents(db, start, end), _count_incidents(db, previous_start, previous_end)),
        _measure("Incidents marked resolved", _count_incidents(db, start, end, resolved_only=True), _count_incidents(db, previous_start, previous_end, resolved_only=True)),
    ]
    return AnalyticsOut(measures=measures, period=f"{start_date.isoformat()} to {end_date.isoformat()}")