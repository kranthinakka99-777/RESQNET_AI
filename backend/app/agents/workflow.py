from typing import TypedDict

from langgraph.graph import END, StateGraph

from app.agents.classification_agent import classify_incident
from app.agents.duplicate_detection_agent import detect_possible_duplicates
from app.agents.priority_assessment_agent import assess_priority
from app.agents.resource_coordination_agent import recommend_resources
from app.agents.route_intelligence_agent import assess_route
from app.agents.situation_reporting_agent import write_situation_report


class AnalysisState(TypedDict, total=False):
    category: str
    description: str
    location: str
    latitude: float | None
    longitude: float | None
    existing_incidents: list[dict]
    resources: list[dict]
    road_blocks: list[dict]
    classification: str
    classification_reason: str
    priority: str
    priority_score: int
    priority_explanation: list[str]
    possible_duplicates: list[dict]
    recommended_resource_ids: list[str]
    route_assessment: str
    route_hazards: list[str]
    situation_summary: str
    ai_provider: str


def _build_graph():
    graph = StateGraph(AnalysisState)
    graph.add_node("classification", classify_incident)
    graph.add_node("duplicate_detection", detect_possible_duplicates)
    graph.add_node("priority_assessment", assess_priority)
    graph.add_node("resource_coordination", recommend_resources)
    graph.add_node("route_intelligence", assess_route)
    graph.add_node("situation_reporting", write_situation_report)
    graph.set_entry_point("classification")
    graph.add_edge("classification", "duplicate_detection")
    graph.add_edge("duplicate_detection", "priority_assessment")
    graph.add_edge("priority_assessment", "resource_coordination")
    graph.add_edge("resource_coordination", "route_intelligence")
    graph.add_edge("route_intelligence", "situation_reporting")
    graph.add_edge("situation_reporting", END)
    return graph.compile()


analysis_graph = _build_graph()


def analyze_incident(state: AnalysisState) -> AnalysisState:
    return analysis_graph.invoke(state)