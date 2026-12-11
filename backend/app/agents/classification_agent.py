def classify_incident(state: dict) -> dict:
    text = f"{state.get('category', '')} {state.get('description', '')}".casefold()
    rules = (
        ("Fire or smoke", ("fire", "smoke", "flame", "burning", "gas leak")),
        ("Medical assistance", ("medical", "injury", "injured", "unconscious", "breathing", "ambulance")),
        ("Road or access hazard", ("road", "blocked", "blockage", "collision", "flood", "tree", "bridge")),
    )
    classification = next((label for label, terms in rules if any(term in text for term in terms)), "Other emergency")
    return {"classification": classification, "classification_reason": "Matched descriptive keywords; dispatcher review required."}