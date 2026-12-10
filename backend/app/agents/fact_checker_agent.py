"""
Step 6 – Fact Checker & Quality Evaluator Agent
─────────────────────────────────────────────────
ReAct role:
  OBSERVE  the moderated story + original analysis
  THINK    whether every claim is grounded in the data
  ACT      score quality 0–10 and provide actionable feedback

Outputs:
  state["quality_score"]    — float 0–10
  state["quality_feedback"] — specific improvement notes

Scoring rubric (2 pts each):
  1. Factual accuracy    — every number matches the source analysis
  2. Narrative quality   — engaging, well-paced, clear structure
  3. Emotional balance   — supportive tone, not blaming
  4. Actionability       — concrete recommendation in closing paragraph
  5. Completeness        — covers the 3 most important findings
"""
import time
import re
from app.agents.state import StoryState
from app.agents.llm_client import get_llm, invoke_llm


def fact_checker_agent(state: StoryState) -> StoryState:
    start = time.time()

    prompt = f"""You are a rigorous peer-reviewer for data storytelling research at TU Dresden.

## OBSERVE
Source analysis (ground truth):
{state['analysis']}

Story under review:
{state['moderated_draft']}

## THINK
Score each dimension honestly:
  1. Factual accuracy  (0–2): Are all numbers/claims traceable to the analysis?
  2. Narrative quality (0–2): Is it engaging, well-structured, clear?
  3. Emotional balance (0–2): Is it empathetic and growth-oriented?
  4. Actionability     (0–2): Does it end with a specific recommendation?
  5. Completeness      (0–2): Does it cover the 3 most important findings?

## ACT
Respond in EXACTLY this format — no extra text, no markdown:
SCORE: <total 0-10>
FEEDBACK: <2-3 sentences identifying the weakest dimension and how to improve it>"""

    llm = get_llm(temperature=0.2)   # low temp for consistent scoring
    response = invoke_llm(llm, prompt)

    # Robust score parsing
    score_match = re.search(r"SCORE[:\s]+([0-9]+(?:\.[0-9]+)?)", response, re.IGNORECASE)
    quality_score = float(score_match.group(1)) if score_match else 7.0
    quality_score = round(min(max(quality_score, 0.0), 10.0), 1)

    # Robust feedback parsing
    feedback_match = re.search(r"FEEDBACK[:\s]+(.+)", response, re.IGNORECASE | re.DOTALL)
    feedback = feedback_match.group(1).strip() if feedback_match else response[:300]

    duration = int((time.time() - start) * 1000)
    trace = {
        "agent":          "Fact Checker & Quality Evaluator",
        "step":           6,
        "status":         "completed",
        "output_preview": f"Score: {quality_score}/10 — {feedback[:180]}",
        "duration_ms":    duration,
    }

    return {
        **state,
        "quality_score":    quality_score,
        "quality_feedback": feedback,
        "agent_trace":      state.get("agent_trace", []) + [trace],
    }
