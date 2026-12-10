"""
SCADS AI Story — uses SCADS LLM endpoint (OpenAI-compatible)
POST /api/story/scads

Model: google/gemma-4-31B-it via https://llm.scads.ai/v1
Multi-role prompt: Analyst → Insight Extractor → Planner → Writer → Editor → Fact Checker → Tone Controller
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.config import SCADS_BASE_URL, SCADS_API_KEY, SCADS_MODEL
from app.routers.upload import get_dataframe
from app.database import save_story

router = APIRouter()


class ScadsRequest(BaseModel):
    dataset_id: str


def _build_stats_text(df) -> str:
    lines: list[str] = [f"Total records: {len(df)}"]
    for col in df.columns[:14]:
        try:
            vc = df[col].value_counts()
            if len(vc) <= 10:
                top = vc.idxmax()
                lines.append(
                    f"{col}: most common = '{top}' "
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


@router.post("/story/scads", summary="SCADS AI: Multi-role story via SCADS LLM endpoint")
def generate_scads_story(req: ScadsRequest):
    df = get_dataframe(req.dataset_id)
    data = _build_stats_text(df)

    prompt = f"""You are a professional data journalist working in a multi-step reasoning system.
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
{data}

Output:
A well-structured data story with clear flow and strong readability."""

    try:
        import openai
        client = openai.OpenAI(
            base_url=SCADS_BASE_URL,
            api_key=SCADS_API_KEY,
        )
        response = client.chat.completions.create(
            model=SCADS_MODEL,
            messages=[{"role": "user", "content": prompt}],
        )
        story = response.choices[0].message.content.strip()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SCADS LLM error: {type(e).__name__}: {e}")

    save_story(req.dataset_id, "scads", story)

    return {"story": story, "type": "scads", "model": SCADS_MODEL}
