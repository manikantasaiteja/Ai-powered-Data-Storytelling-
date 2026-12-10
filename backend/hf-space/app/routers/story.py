"""
Step 4 – Story Drafter (Basic / single-prompt)
POST /api/story/basic
"""
from fastapi import APIRouter
from pydantic import BaseModel
from langchain_ollama import OllamaLLM
from app.config import OLLAMA_BASE_URL, OLLAMA_MODEL
from app.routers.upload import get_dataframe
from app.database import save_story

router = APIRouter()


class StoryRequest(BaseModel):
    dataset_id: str


@router.post("/story/basic", summary="Step 4: Single-prompt AI story (Basic)")
def generate_basic_story(req: StoryRequest):
    df = get_dataframe(req.dataset_id)

    # Build a concise stats string regardless of dataset format
    stats_lines: list[str] = [f"- Total records: {len(df)}"]
    for col in df.columns[:12]:           # sample up to 12 columns
        try:
            vc = df[col].value_counts()
            if len(vc) <= 8:              # categorical
                top = vc.idxmax()
                stats_lines.append(f"- {col}: most common = '{top}' ({vc.max()} records)")
            else:                          # numeric
                stats_lines.append(f"- {col}: mean={df[col].mean():.1f}, max={df[col].max()}")
        except Exception:
            pass

    stats_text = "\n".join(stats_lines)

    prompt = f"""You are a data storyteller writing for a digital wellness research report.
Using only the statistics below, write a compelling 3-paragraph narrative that:
1. Opens with the single most striking finding
2. Explores key patterns, contrasts, and what they mean for real people
3. Closes with one specific, actionable recommendation

Rules: flowing prose only — no bullet points. Professional yet engaging tone.

Dataset statistics:
{stats_text}

Story:"""

    llm = OllamaLLM(base_url=OLLAMA_BASE_URL, model=OLLAMA_MODEL, temperature=0.7)
    story = llm.invoke(prompt).strip()

    # Step 8 – persist to Supabase
    save_story(req.dataset_id, "basic", story)

    return {"story": story, "type": "basic"}
