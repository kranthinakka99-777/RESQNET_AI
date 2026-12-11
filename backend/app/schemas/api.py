from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

IncidentPriority = Literal["Critical", "High", "Moderate", "Low"]
IncidentStatus = Literal["Units responding", "Assigned", "In review", "Resolved"]
ResourceStatus = Literal["Responding", "Available", "Assigned"]
UserRole = Literal["citizen", "dispatcher", "admin"]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: UserRole
    initials: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: UserOut


class HealthOut(BaseModel):
    status: Literal["ok"]
    services: list[str]


class IncidentCreate(BaseModel):
    category: str = Field(min_length=2, max_length=64)
    description: str = Field(min_length=10, max_length=5000)
    location: str = Field(min_length=2, max_length=240)
    contact: str | None = Field(default=None, max_length=320)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    is_simulated: bool = False

    @model_validator(mode="after")
    def coordinates_are_a_pair(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must be provided together")
        return self


class IncidentPatch(BaseModel):
    priority: IncidentPriority | None = None
    status: IncidentStatus | None = None
    unitIds: list[str] | None = Field(default=None, max_length=20)

    @model_validator(mode="after")
    def reject_dispatch_fields(self):
        if self.unitIds is not None:
            raise ValueError("resource assignment requires a separate dispatch request and human approval")
        if self.status in {"Assigned", "Units responding"}:
            raise ValueError("dispatch-related status changes require a separate dispatch request and human approval")
        return self


class IncidentOut(BaseModel):
    id: str
    title: str
    location: str
    latitude: float | None
    longitude: float | None
    category: str
    priority: IncidentPriority
    status: IncidentStatus
    assignedUnits: list[str]
    updated: str
    description: str
    reporter: str
    isSimulated: bool


class IncidentListOut(BaseModel):
    items: list[IncidentOut]
    total: int


class ResourceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    type: str = Field(min_length=2, max_length=40)
    location: str = Field(min_length=2, max_length=240)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    is_simulated: bool = False

    @model_validator(mode="after")
    def coordinates_are_a_pair(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must be provided together")
        return self


class ResourcePatch(BaseModel):
    status: ResourceStatus | None = None
    incidentId: str | None = None

    @model_validator(mode="after")
    def reject_unapproved_assignment(self):
        if self.incidentId is not None or self.status in {"Assigned", "Responding"}:
            raise ValueError("resource assignment requires a separate dispatch request and human approval")
        return self


class ResourceOut(BaseModel):
    id: str
    name: str
    type: str
    location: str
    assignment: str
    status: ResourceStatus
    incidentId: str | None
    latitude: float | None
    longitude: float | None
    isSimulated: bool


class ResourceListOut(BaseModel):
    items: list[ResourceOut]
    total: int


class DispatchRequestCreate(BaseModel):
    resourceIds: list[str] = Field(min_length=1, max_length=20)
    reason: str = Field(min_length=8, max_length=500)


class DispatchRequestOut(BaseModel):
    id: str
    incidentId: str
    status: Literal["Pending", "Approved", "Rejected"]
    resourceIds: list[str]
    reason: str
    requestedById: str
    approvedById: str | None
    createdAt: datetime
    decidedAt: datetime | None


class DispatchDecision(BaseModel):
    note: str = Field(min_length=8, max_length=500)


class RouteRecommendation(BaseModel):
    unit: str
    destination: str
    origin: str
    eta: int | None
    route: str
    hazard: str
    status: Literal["Recommended", "Caution"]


class RouteListOut(BaseModel):
    recommendations: list[RouteRecommendation]


class BriefingOut(BaseModel):
    id: str
    title: str
    area: str
    confidence: float
    state: Literal["Operator review", "Corroborated", "Monitor"]
    summary: str
    createdAt: datetime
    isSimulated: bool


class BriefingListOut(BaseModel):
    items: list[BriefingOut]
    generatedAt: str


class AnalyticsMeasure(BaseModel):
    name: str
    current: str
    previous: str
    direction: str
    currentValue: float
    previousValue: float
    scale: float


class AnalyticsOut(BaseModel):
    measures: list[AnalyticsMeasure]
    period: str


class CitizenReportOut(IncidentOut):
    pass


class CitizenReportListOut(BaseModel):
    items: list[CitizenReportOut]
    total: int


class ReferenceDataOut(BaseModel):
    incidentCategories: list[str]
    incidentStatuses: list[str]
    resourceTypes: list[str]
    assignees: list[str]


class RoadBlockCreate(BaseModel):
    location: str = Field(min_length=2, max_length=240)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    description: str = Field(min_length=5, max_length=500)
    incidentId: str | None = None

    @model_validator(mode="after")
    def coordinates_are_a_pair(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must be provided together")
        return self


class AIAnalysisRequest(BaseModel):
    incidentId: str | None = None
    category: str = Field(min_length=2, max_length=64)
    description: str = Field(min_length=10, max_length=5000)
    location: str = Field(min_length=2, max_length=240)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class AIAnalysisOut(BaseModel):
    classification: str
    priority: IncidentPriority
    priorityScore: int
    explanation: list[str]
    possibleDuplicates: list[dict[str, str | float]]
    recommendedResourceIds: list[str]
    routeAssessment: str
    hazards: list[str]
    situationSummary: str
    aiProvider: Literal["Gemini", "rules"]
    requiresHumanReview: Literal[True] = True