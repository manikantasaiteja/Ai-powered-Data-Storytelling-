"""
Real-time streaming endpoints — Server-Sent Events (Gemini via google-genai SDK)
POST /api/story/stream/agentic   → Agentic AI  (compact stats)
POST /api/story/stream/llm       → LLM Generator (rich stats)

Events emitted:
  data: {"type": "agent",  "agent": "...", "step": N, "total": N}
  data: {"type": "token",  "text": "..."}
  data: {"type": "done",   "story": "..."}
  data: {"type": "error",  "message": "..."}
"""
import json
import asyncio
import logging
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from app.config import GEMINI_API_KEY, GEMINI_MODEL
from app.routers.upload import get_dataframe
from app.database import save_story

logger = logging.getLogger(__name__)
router = APIRouter()

AGENTS = [
    "Data Analyst",
    "Insight Extractor",
    "Narrative Planner",
    "Story Writer",
    "Editor",
    "Fact Checker",
    "Tone Controller",
]


class StreamRequest(BaseModel):
    dataset_id: str


# ── Stats builders ────────────────────────────────────────────────────────────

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
    lines += ["", "--- Sample Rows (first 3) ---"]
    try:
        lines.append(df.head(3).to_string(index=False, max_cols=10))
    except Exception:
        pass
    result = "\n".join(lines)
    # Cap at 3000 chars to stay inside Gemini token limits
    if len(result) > 3000:
        result = result[:3000] + "\n... (truncated)"
    return result


def _prompt(data: str) -> str:
    return f"""You are a professional data journalist. Write a compelling data story using the dataset statistics below.

Internally simulate these editorial roles in order:
1. Data Analyst — identify the most meaningful patterns and trends
2. Insight Extractor — extract the top 3–4 key insights
3. Narrative Planner — plan a clear structure: opening, body, conclusion
4. Story Writer — write 4 engaging, fact-based paragraphs in flowing prose
5. Editor — improve clarity, vary sentence length, remove jargon
6. Fact Checker — ensure every statistic is traceable to the data provided
7. Tone Controller — warm, human, optimistic tone; no robotic phrases

Strict rules:
- Output ONLY the final story — no role labels, no headers, no bullet points
- Do NOT write "this data shows" or similar meta-phrases
- Do NOT invent statistics not present in the data
- Keep length 300–400 words

Dataset statistics:
{data}

Story:"""


# ── Core SSE generator ────────────────────────────────────────────────────────

async def _stream_story(dataset_id: str, use_rich_stats: bool):
    def sse(obj: dict) -> str:
        return f"data: {json.dumps(obj)}\n\n"

    # Load dataframe
    try:
        df = get_dataframe(dataset_id)
    except Exception as e:
        yield sse({"type": "error", "message": str(e)})
        return

    data   = _stats_rich(df) if use_rich_stats else _stats_compact(df)
    prompt = _prompt(data)

    # Animate agent steps
    for i, agent in enumerate(AGENTS):
        yield sse({"type": "agent", "agent": agent, "step": i + 1, "total": len(AGENTS)})
        await asyncio.sleep(0.3)

    # Stream tokens from Gemini using the new google-genai SDK
    full_story = ""
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=GEMINI_API_KEY)

        config = types.GenerateContentConfig(
            temperature=0.7,
            max_output_tokens=1024,
            safety_settings=[
                types.SafetySetting(
                    category="HARM_CATEGORY_HARASSMENT",
                    threshold="BLOCK_NONE",
                ),
                types.SafetySetting(
                    category="HARM_CATEGORY_HATE_SPEECH",
                    threshold="BLOCK_NONE",
                ),
                types.SafetySetting(
                    category="HARM_CATEGORY_SEXUALLY_EXPLICIT",
                    threshold="BLOCK_NONE",
                ),
                types.SafetySetting(
                    category="HARM_CATEGORY_DANGEROUS_CONTENT",
                    threshold="BLOCK_NONE",
                ),
            ],
        )

        for chunk in client.models.generate_content_stream(
            model=GEMINI_MODEL,
            contents=prompt,
            config=config,
        ):
            # Safely extract text — chunk.text can be None on metadata chunks
            token = ""
            try:
                token = chunk.text or ""
            except Exception:
                pass

            if token:
                full_story += token
                yield sse({"type": "token", "text": token})
                await asyncio.sleep(0)  # yield to event loop so chunks flush

    except Exception as e:
        logger.error("Gemini streaming error: %s", e, exc_info=True)
        yield sse({"type": "error", "message": f"Gemini error: {type(e).__name__}: {e}"})
        return

    if not full_story:
        yield sse({"type": "error", "message": "Gemini returned an empty response. Please try again."})
        return

    save_story(dataset_id, "stream_llm" if use_rich_stats else "stream_agentic", full_story)
    yield sse({"type": "done", "story": full_story})


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.post("/story/stream/agentic", summary="Stream: Agentic AI story via Gemini")
async def stream_agentic(req: StreamRequest):
    return StreamingResponse(
        _stream_story(req.dataset_id, use_rich_stats=False),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.post("/story/stream/llm", summary="Stream: LLM Generator story via Gemini")
async def stream_llm(req: StreamRequest):
    return StreamingResponse(
        _stream_story(req.dataset_id, use_rich_stats=True),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
