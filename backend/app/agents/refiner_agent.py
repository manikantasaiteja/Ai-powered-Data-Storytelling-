"""
Step 7 – Refinement Loop Agent (×3 max)
─────────────────────────────────────────
ReAct role:
  OBSERVE  the quality score, feedback, and current story
  THINK    which specific weaknesses to address in this iteration
  ACT      produce an improved version that directly addresses the feedback

Triggered only when quality_score ≤ 8.0.
After refining, the story goes back through Steps 5–6 (moderation → quality check).

Outputs:
  state["final_story"]      — improved story text
  state["moderated_draft"]  — same (feeds back into emotional moderator)
  state["iteration"]        — incremented counter
"""
import time
from app.agents.state import StoryState
from app.agents.llm_client import get_llm, invoke_llm


def refiner_agent(state: StoryState) -> StoryState:
    start = time.time()
    iteration = state.get("iteration", 0) + 1

    prompt = f"""You are an expert editor doing revision #{iteration} of a data story.

## OBSERVE
Current quality score: {state['quality_score']}/10
Reviewer feedback:
{state['quality_feedback']}

Current story:
{state['moderated_draft']}

## THINK
What are the 2–3 most impactful changes I can make to directly address the feedback?
What specific words, sentences or paragraphs need to change?

## ACT
Rewrite the complete story incorporating the feedback.
Rules:
- Address EVERY point in the reviewer feedback
- Keep the same 4-paragraph structure
- Preserve all factual numbers and claims
- Do NOT add new information not present in the original
- Make each revision noticeably better than the last

Improved story (iteration {iteration}):"""

    llm = get_llm(temperature=0.6)
    refined = invoke_llm(llm, prompt)

    duration = int((time.time() - start) * 1000)
    trace = {
        "agent":          "Refiner Agent",
        "step":           7,
        "status":         "completed",
        "output_preview": f"Iteration {iteration}/3 — {refined[:200]}…",
        "duration_ms":    duration,
    }

    return {
        **state,
        "final_story":     refined,
        "moderated_draft": refined,   # re-enters emotional moderation
        "iteration":       iteration,
        "agent_trace":     state.get("agent_trace", []) + [trace],
    }
