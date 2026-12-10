"""
Step 5 – Emotional Moderator Agent
────────────────────────────────────
ReAct role:
  OBSERVE  the drafted story and the original analysis
  THINK    whether the tone could shame, blame or discourage the reader
  ACT      rewrite the story with empathetic, growth-oriented language

Outputs:
  state["moderated_draft"] — tone-adjusted story passed to Fact Checker
"""
import time
from app.agents.state import StoryState
from app.agents.llm_client import get_llm, invoke_llm


def emotional_moderator_agent(state: StoryState) -> StoryState:
    start = time.time()

    # Use refined story on later iterations, original draft on first pass
    current = state.get("final_story") or state.get("draft", "")

    prompt = f"""You are an emotional intelligence editor for digital wellness research.

## OBSERVE
Current story draft:
{current}

## THINK
- Does any sentence blame, shame or guilt-trip the reader?
- Are negative findings framed as problems with people, or as patterns to understand?
- Is the language inclusive and non-judgemental?
- Does the closing motivate positive change or induce anxiety?

## ACT
Rewrite the story applying these rules:
1. Replace blame language with curiosity ("struggles with" → "faces the challenge of")
2. Frame negative findings as growth opportunities, not failures
3. Use "we" and "people" language rather than singling out groups
4. End on a motivating, actionable note — not a warning
5. Preserve ALL factual content and specific numbers — only adjust tone and word choice
6. Keep the same 4-paragraph structure

Emotionally moderated story:"""

    llm = get_llm(temperature=0.5)
    moderated = invoke_llm(llm, prompt)

    duration = int((time.time() - start) * 1000)
    trace = {
        "agent":          "Emotional Moderator",
        "step":           5,
        "status":         "completed",
        "output_preview": moderated[:220] + ("…" if len(moderated) > 220 else ""),
        "duration_ms":    duration,
    }

    return {
        **state,
        "moderated_draft": moderated,
        "agent_trace":     state.get("agent_trace", []) + [trace],
    }
