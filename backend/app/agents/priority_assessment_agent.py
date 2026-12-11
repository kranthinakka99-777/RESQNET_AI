PRIORITY_TERMS = {
    "Critical": ("not breathing", "unconscious", "trapped", "multiple injuries", "explosion", "structural collapse", "active fire"),
    "High": ("severe", "major injury", "rapidly spreading", "hazardous material", "multiple people", "child"),
    "Moderate": ("injury", "smoke", "blocked road", "vehicle collision", "flooding"),
}


def assess_priority(state: dict) -> dict:
    text = state.get("description", "").casefold()
    evidence = [term for terms in PRIORITY_TERMS.values() for term in terms if term in text]
    if any(term in text for term in PRIORITY_TERMS["Critical"]):
        score, priority = 90, "Critical"
    elif any(term in text for term in PRIORITY_TERMS["High"]):
        score, priority = 70, "High"
    elif any(term in text for term in PRIORITY_TERMS["Moderate"]):
        score, priority = 45, "Moderate"
    else:
        score, priority = 25, "Low"
    explanation = [f"Description contains: {', '.join(evidence)}."] if evidence else ["No configured urgency phrase matched; default score is low."]
    explanation.append("Automated score is advisory and must be reviewed by a dispatcher.")
    return {"priority": priority, "priority_score": score, "priority_explanation": explanation}