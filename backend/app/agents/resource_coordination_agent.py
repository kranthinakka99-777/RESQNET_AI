def recommend_resources(state: dict) -> dict:
    category = state.get("classification", "").casefold()
    preferred = "medical" if "medical" in category else "fire" if "fire" in category else None
    resources = [resource for resource in state.get("resources", []) if resource.get("status") == "Available"]
    resources.sort(key=lambda resource: (0 if preferred and preferred in resource.get("type", "").casefold() else 1, resource.get("name", "")))
    return {"recommended_resource_ids": [resource["id"] for resource in resources[:5]]}