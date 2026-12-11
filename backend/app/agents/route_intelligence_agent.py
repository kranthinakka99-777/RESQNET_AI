def assess_route(state: dict) -> dict:
    reported_blocks = [
        block for block in state.get("road_blocks", [])
        if block.get("status") == "Reported"
    ]
    hazards = [f"Reported blockage at {block['location']}: {block['description']}" for block in reported_blocks[:10]]
    if state.get("latitude") is None:
        assessment = "No incident coordinates or verified routing provider are available; confirm routes manually."
    else:
        assessment = "Incident coordinates are recorded, but no verified routing provider is configured; confirm routes manually."
    return {"route_assessment": assessment, "route_hazards": hazards}