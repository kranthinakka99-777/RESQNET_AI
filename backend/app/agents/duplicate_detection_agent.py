from difflib import SequenceMatcher
import re


def _normalize(value: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", value.casefold()))


def detect_possible_duplicates(state: dict) -> dict:
    description_terms = _normalize(state.get("description", ""))
    location = state.get("location", "").casefold().strip()
    matches = []
    for incident in state.get("existing_incidents", []):
        other_terms = _normalize(incident.get("description", ""))
        union = description_terms | other_terms
        overlap = len(description_terms & other_terms) / len(union) if union else 0.0
        same_location = location == incident.get("location", "").casefold().strip()
        score = min(1.0, overlap * 0.8 + (0.2 if same_location else 0.0))
        if score >= 0.35:
            matches.append({"id": incident["id"], "score": round(score, 2)})
    matches.sort(key=lambda result: result["score"], reverse=True)
    return {"possible_duplicates": matches[:5]}