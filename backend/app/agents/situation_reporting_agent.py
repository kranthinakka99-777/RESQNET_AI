import json

from app.config import settings


def _rule_summary(state: dict) -> str:
    return (
        f"Reported {state.get('classification', 'incident').lower()} at {state.get('location')}. "
        f"Suggested priority is {state.get('priority')} (score {state.get('priority_score')}/100). "
        "This machine-generated assessment is advisory and requires dispatcher review."
    )


def write_situation_report(state: dict) -> dict:
    if not (settings.enable_gemini_analysis and settings.gemini_api_key):
        return {"situation_summary": _rule_summary(state), "ai_provider": "rules"}

    try:
        from google import genai

        client = genai.Client(api_key=settings.gemini_api_key)
        response = client.interactions.create(
            model=settings.gemini_model,
            input=(
                "Write a concise emergency operations situation summary using only the facts provided. "
                "Do not recommend dispatch or make unsupported claims. State that operator review is required.\n"
                f"Category: {state.get('classification')}\n"
                f"Location: {state.get('location')}\n"
                f"Description: {state.get('description')}\n"
                f"Priority assessment: {state.get('priority')} ({state.get('priority_score')}/100)"
            ),
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": {
                    "type": "object",
                    "properties": {"summary": {"type": "string"}},
                    "required": ["summary"],
                },
            },
            store=False,
        )
        content = json.loads(response.output_text or "{}")
        summary = content.get("summary")
        if isinstance(summary, str) and summary.strip():
            return {"situation_summary": summary.strip()[:2000], "ai_provider": "Gemini"}
    except Exception:
        pass
    return {"situation_summary": _rule_summary(state), "ai_provider": "rules"}