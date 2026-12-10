"""
Agentic AI + LLM Generator story endpoints — powered by Gemini

POST /api/story/scads        → Agentic AI  (compact stats, up to 14 columns)
POST /api/story/scads/basic  → LLM Generator (all columns + sample rows)

Model: Gemini (GEMINI_MODEL from config)
Multi-role prompt: Analyst → Insight Extractor → Planner → Writer → Editor → Fact Checker → Tone Controller
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.config import GEMINI_API_KEY, GEMINI_MODEL
from app.routers.upload import get_dataframe
from app.database import save_story

router = APIRouter()


class ScadsRequest(BaseModel):
    dataset_id: str


class ScadsBasicRequest(BaseModel):
    dataset_id: str


def _stats_compact(df) -> str:
    lines = [f"Total records: {len(df)}"]
    for col in df.columns[:14]:
        try:
            vc = df[col].value_counts()
            if len(vc) <= 10:
                lines.append(
                    f"{col}: most common = '{vc.idxmax()}' "
                    f"({vc.max()} records, {len(vc)} unique values)"
                )
            else:
                lines.append(
                    f"{col}: mean={df[col].mean():.1f}, "
                    f"min={df[col].min()}, max={df[col].max()}"
                )
        except Exception:
            pass
    return "\n".join(lines)


def _stats_rich(df) -> str:
    lines = [
        f"Dataset: {len(df)} rows × {len(df.columns)} columns",
        f"Columns: {', '.join(df.columns.tolist())}",
        "",
        "--- Column Statistics ---",
    ]
    for col in df.columns:
        try:
            vc = df[col].value_counts()
            if len(vc) <= 15:
                top3 = vc.head(3)
                summary = ", ".join(f"'{k}': {v}" for k, v in top3.items())
                lines.append(f"{col} ({len(vc)} unique) — top values: {summary}")
            else:
                lines.append(
                    f"{col} (numeric) — mean={df[col].mean():.2f}, "
                    f"median={df[col].median():.2f}, "
                    f"min={df[col].min()}, max={df[col].max()}"
                )
        except Exception:
            pass
    lines += ["", "--- Sample Rows (first 5) ---"]
    try:
        lines.append(df.head(5).to_string(index=False))
    except Exception:
        pass
    return "\n".join(lines)


def _build_prompt(data: str) -> str:
    return f"""You are a professional data journalist working in a multi-step reasoning system.
Simulate these roles internally:

1. Data Analyst — carefully analyze the dataset, identify meaningful patterns and trends
2. Insight Extractor — extract the most important insights; focus only on what the data shows
3. Narrative Planner — organise insights into a clear beginning, middle, and conclusion
4. Story Writer — write a compelling and natural data story, engaging and slightly emotional but grounded in facts
5. Editor — improve clarity, flow, and readability; ensure the story is smooth and well-structured
6. Fact Checker — do NOT introduce assumptions or unsupported claims; only include what can be inferred from the data
7. Tone Controller — use a natural, human tone; avoid overly technical or robotic language

Rules:
- Do NOT include placeholders like [Your Name]
- Do NOT mention "this data shows" or similar robotic phrases
- Do NOT introduce tools, apps, or external assumptions
- Keep the story realistic and fact-based
- Use vivid but simple language
- Keep the length around 300–400 words

Data:
{data}

Output:
A well-structured data story with clear flow and strong readability."""


def _call_gemini(prompt: str) -> str:
    """Call Gemini via the new google-genai SDK and return the story text."""
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=GEMINI_API_KEY)
    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(
            temperature=0.7,
            max_output_tokens=1024,
        ),
    )
    return response.text.strip()


@router.post("/story/scads", summary="Agentic AI: Multi-role story via Gemini")
def generate_scads_story(req: ScadsRequest):
    df     = get_dataframe(req.dataset_id)
    data   = _stats_compact(df)
    prompt = _build_prompt(data)
    try:
        story = _call_gemini(prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini error: {type(e).__name__}: {e}")
    save_story(req.dataset_id, "agentic_ai", story)
    return {"story": story, "type": "agentic_ai", "model": GEMINI_MODEL}


@router.post("/story/scads/basic", summary="LLM Generator: Multi-role story via Gemini (rich stats)")
def generate_scads_basic_story(req: ScadsBasicRequest):
    df     = get_dataframe(req.dataset_id)
    data   = _stats_rich(df)
    prompt = _build_prompt(data)
    try:
        story = _call_gemini(prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini error: {type(e).__name__}: {e}")
    save_story(req.dataset_id, "llm_generator", story)
    return {"story": story, "type": "llm_generator", "model": GEMINI_MODEL}
