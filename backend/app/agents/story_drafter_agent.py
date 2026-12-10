"""
Step 4 – Story Drafter Agent (Agentic path)
────────────────────────────────────────────
ReAct role: OBSERVE the structured analysis, THINK about narrative arc,
            ACT by writing a 4-paragraph data story in flowing prose.

Outputs:
  state["draft"] — raw story passed to Emotional Moderator
"""
import time
from app.agents.state import StoryState
from app.agents.llm_client import get_llm, invoke_llm


def story_drafter_agent(state: StoryState) -> StoryState:
    start = time.time()

    prompt = f"""You are an expert data storyteller writing for an academic research report
at Technische Universität Dresden on screen time and digital productivity.

## OBSERVE
Data analysis from Step 2:
{state['analysis']}

## THINK
How can I turn these findings into a compelling, human-centred narrative?
What is the emotional journey? What concrete details make it vivid?

## ACT
Write exactly 4 paragraphs:
  Para 1 — Scene-setting opening with the single most striking statistic
  Para 2 — Explore patterns and what they reveal about real behaviour
  Para 3 — Contrast: who is doing well vs struggling, and why
  Para 4 — Forward-looking recommendation with a specific, actionable next step

Rules:
- Flowing prose only, NO bullet points
- Each paragraph 3–5 sentences
- Use specific numbers from the analysis
- Tone: professional, engaging, empathetic

Story:"""

    llm = get_llm(temperature=0.8)   # higher temp for creative writing
    draft = invoke_llm(llm, prompt)

    duration = int((time.time() - start) * 1000)
    trace = {
        "agent":          "Story Drafter Agent",
        "step":           4,
        "status":         "completed",
        "output_preview": draft[:220] + ("…" if len(draft) > 220 else ""),
        "duration_ms":    duration,
    }

    return {
        **state,
        "draft":       draft,
        "agent_trace": state.get("agent_trace", []) + [trace],
    }
