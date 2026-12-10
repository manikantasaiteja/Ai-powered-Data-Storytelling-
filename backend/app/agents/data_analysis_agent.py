"""
Step 2 – Data Analysis Agent
────────────────────────────
ReAct role: OBSERVE the raw dataset stats, THINK about patterns,
            ACT by producing a structured analysis for downstream agents.

Outputs:
  state["analysis"] — bullet-point insights consumed by Story Drafter
"""
import time
from app.agents.state import StoryState
from app.agents.llm_client import get_llm, invoke_llm


def data_analysis_agent(state: StoryState) -> StoryState:
    start = time.time()
    stats = state["raw_stats"]

    # Format stats for the LLM
    stats_text = "\n".join(
        f"  • {k.replace('_', ' ').title()}: {v}"
        for k, v in stats.items()
        if not isinstance(v, (list, dict))      # skip nested structures
    )

    prompt = f"""You are a senior data analyst specialising in digital behaviour and productivity research.

## OBSERVE
The dataset contains the following statistics:
{stats_text}

## THINK
What are the most important patterns, correlations, and anomalies in this data?
Which findings would matter most to a reader interested in screen time and productivity?

## ACT
Produce a structured analysis with exactly these four sections:
1. KEY FINDINGS (3-4 bullet points, each starting with a specific number/percentage)
2. NOTABLE PATTERNS (2-3 sentences on correlations or trends)
3. SEGMENTS OF CONCERN (1-2 sentences on high-risk user groups or behaviours)
4. STANDOUT POSITIVE (1 sentence on the most encouraging finding)

Be concise. Max 280 words total.

Analysis:"""

    llm = get_llm(temperature=0.3)   # low temp for factual analysis
    analysis = invoke_llm(llm, prompt)

    duration = int((time.time() - start) * 1000)
    trace = {
        "agent":          "Data Analysis Agent",
        "step":           2,
        "status":         "completed",
        "output_preview": analysis[:220] + ("…" if len(analysis) > 220 else ""),
        "duration_ms":    duration,
    }

    return {
        **state,
        "analysis":    analysis,
        "agent_trace": state.get("agent_trace", []) + [trace],
    }
