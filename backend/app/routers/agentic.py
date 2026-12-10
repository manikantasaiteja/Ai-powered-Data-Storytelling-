"""
Steps 3 + 5 + 6 + 7 + 8 – Agentic Pipeline endpoint
POST /api/agentic/generate-story
Delegates to the LangGraph ReAct orchestrator.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.routers.upload import get_dataframe
from app.agents.orchestrator import run_pipeline
from app.database import save_story

router = APIRouter()


class AgenticRequest(BaseModel):
    dataset_id: str


@router.post("/agentic/generate-story",
             summary="Steps 3–8: Full ReAct Multi-Agent LangGraph pipeline")
def agentic_generate(req: AgenticRequest):
    df = get_dataframe(req.dataset_id)

    try:
        result = run_pipeline(df)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Pipeline error: {type(e).__name__}: {e}")

    save_story(
        req.dataset_id,
        "agentic",
        result["story"],
        result.get("quality_score", 0.0),
    )

    return result
