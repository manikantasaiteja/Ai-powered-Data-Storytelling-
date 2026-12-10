"""
Step 4 – Story Drafter (Basic / single-prompt)
POST /api/story/basic

Supports two prompt styles via `prompt_style`:
  - "simple"  → concise 3-paragraph prompt (default)
  - "scads"   → multi-role SCADS prompt (Data Analyst → Editor → Fact Checker chain)
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Literal
from app.agents.llm_client import get_llm
from app.routers.upload import get_dataframe
from app.database import save_story

router = APIRouter()


class StoryRequest(BaseModel):
    dataset_id: str
    prompt_style: Literal["simple", "scads"] = "simple"


def _build_stats_text(df) -> str:
    lines: list[str] = [f"- Total records: {len(df)}"]
    for col in df.columns[:14]:
        try:
            vc = df[col].value_counts()
            if len(vc) <= 10:
                top = vc.idxmax()
                lines.append(f"- {col}: most common = '{top}' ({vc.max()} records, {len(vc)} unique values)")
            else:
                lines.append(f"- {col}: mean={df[col].mean():.1f}, min={df[col].min()}, max={df[col].max()}")
        except Exception:
            pass
    return "\n".join(lines)


def _simple_prompt(stats_text: str) -> str:
    return f"""You are a data storyteller writing for a digital wellness research report.
Using only the statistics below, write a compelling 3-paragraph narrative that:
1. Opens with the single most striking finding
2. Explores key patterns, contrasts, and what they mean for real people
3. Closes with one specific, actionable recommendation

Rules: flowing prose only — no bullet points. Professional yet engaging tone.

Dataset statistics:
{stats_text}

Story:"""


def _scads_prompt(stats_text: str) -> str:
    return f"""You are a professional data journalist working in a multi-step reasoning system.
Your task is to simulate the following roles internally:

1. Data Analyst:
   - Carefully analyze the dataset
   - Identify meaningful patterns, trends, and differences across groups

2. Insight Extractor:
   - Extract the most important and relevant insights
   - Focus only on what can be inferred from the data

3. Narrative Planner:
   - Organize insights into a logical structure
   - Define a clear beginning, middle, and conclusion

4. Story Writer:
   - Write a compelling and natural data story
   - Make it engaging and slightly emotional, but grounded in facts

5. Editor:
   - Improve clarity, flow, and readability
   - Ensure the story is smooth and well-structured

6. Fact Checker:
   - Do NOT introduce assumptions or unsupported claims
   - Only include information that can be reasonably inferred from the data

7. Tone Controller:
   - Use a natural, human tone
   - Avoid overly technical or robotic language

Rules:
- Do NOT include placeholders like [Your Name]
- Do NOT mention "this data shows" or similar robotic phrases
- Do NOT introduce tools, apps, or external assumptions
- Keep the story realistic and fact-based
- Use vivid but simple language
- Keep the length around 300–400 words

Data:
{stats_text}

Output:
A well-structured data story with clear flow and strong readability."""


@router.post("/story/basic", summary="Step 4: Single-prompt AI story (Basic)")
def generate_basic_story(req: StoryRequest):
    df = get_dataframe(req.dataset_id)
    stats_text = _build_stats_text(df)

    prompt = _scads_prompt(stats_text) if req.prompt_style == "scads" else _simple_prompt(stats_text)

    try:
        llm = get_llm(temperature=0.7)
        response = llm.invoke(prompt)
        story = response.content if hasattr(response, "content") else str(response)
        story = story.strip()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM error: {type(e).__name__}: {e}")

    save_story(req.dataset_id, f"basic_{req.prompt_style}", story)

    return {"story": story, "type": "basic", "prompt_style": req.prompt_style}
