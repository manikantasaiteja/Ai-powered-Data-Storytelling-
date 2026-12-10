"""
Step 3 – Orchestrator (LangGraph ReAct Multi-Agent Pipeline)
──────────────────────────────────────────────────────────────
Implements the full 8-step architecture from the TU Dresden diagram:

  Step 1 ← handled by upload router (CSV ingestion)
  Step 2 → data_analysis_agent
  Step 3 → THIS FILE (LangGraph orchestration)
  Step 4 → story_drafter_agent
  Step 5 → emotional_moderator_agent
  Step 6 → fact_checker_agent
  Step 7 → refiner_agent (loop ≤3x if score ≤ 8/10)
  Step 8 ← handled by agentic router (Supabase storage)

Graph topology:
  data_analysis → story_drafter → emotional_moderator → fact_checker
                                          ↑                    ↓
                                       refiner ←── (score ≤ 8) ┘
                                                                ↓
                                                           finalise → END
"""
import re
import pandas as pd
from typing import Literal
from langgraph.graph import StateGraph, END

from app.agents.state import StoryState
from app.agents.data_analysis_agent       import data_analysis_agent
from app.agents.story_drafter_agent       import story_drafter_agent
from app.agents.emotional_moderator_agent import emotional_moderator_agent
from app.agents.fact_checker_agent        import fact_checker_agent
from app.agents.refiner_agent             import refiner_agent

MAX_ITERATIONS    = 3
QUALITY_THRESHOLD = 8.0


# ── Graph nodes ───────────────────────────────────────────────────────────────

def _finalise(state: StoryState) -> StoryState:
    """Pick the best available story text as the final output."""
    return {
        **state,
        "final_story": (
            state.get("final_story")
            or state.get("moderated_draft")
            or state.get("draft", "")
        ),
    }


def _should_refine(state: StoryState) -> Literal["refiner", "done"]:
    """Conditional edge: loop back through refiner if quality not yet met."""
    if (
        state["quality_score"] <= QUALITY_THRESHOLD
        and state.get("iteration", 0) < MAX_ITERATIONS
    ):
        return "refiner"
    return "done"


# ── Graph builder ─────────────────────────────────────────────────────────────

def _build_graph() -> StateGraph:
    g = StateGraph(StoryState)

    g.add_node("data_analysis",       data_analysis_agent)
    g.add_node("story_drafter",       story_drafter_agent)
    g.add_node("emotional_moderator", emotional_moderator_agent)
    g.add_node("fact_checker",        fact_checker_agent)
    g.add_node("refiner",             refiner_agent)
    g.add_node("finalise",            _finalise)

    g.set_entry_point("data_analysis")

    g.add_edge("data_analysis",       "story_drafter")
    g.add_edge("story_drafter",       "emotional_moderator")
    g.add_edge("emotional_moderator", "fact_checker")

    g.add_conditional_edges(
        "fact_checker",
        _should_refine,
        {"refiner": "refiner", "done": "finalise"},
    )
    g.add_edge("refiner",   "emotional_moderator")  # re-enter loop
    g.add_edge("finalise",  END)

    return g


# ── Stats extractor — works for all three dataset formats ─────────────────────

def _extract_stats(df: pd.DataFrame) -> dict:
    """
    Build a flat stats dict regardless of dataset format:
      A) Numeric  (total_screen_time_hours, productivity_score, …)
      B) Survey   (Age Group, Device, App Category, …)
      C) LLM      (instruction / response columns)
    """
    cols = set(df.columns)
    stats: dict = {"total_records": len(df)}

    # ── Format A: numeric ────────────────────────────────────────────────────
    if "total_screen_time_hours" in cols:
        def sm(c): return round(float(df[c].mean()), 2) if c in cols else "N/A"
        def top(c): return str(df[c].value_counts().idxmax()) if c in cols else "N/A"
        stats.update({
            "avg_screen_time_hours":   sm("total_screen_time_hours"),
            "avg_productive_hours":    sm("productive_time_hours"),
            "avg_productivity_score":  sm("productivity_score"),
            "avg_attention_span_min":  sm("attention_span_minutes"),
            "avg_sleep_hours":         sm("sleep_hours"),
            "most_common_mood":        top("mood"),
            "top_device":              top("primary_device"),
            "pct_high_screen_time":    round(float((df["total_screen_time_hours"] > 8).mean() * 100), 1),
            "unique_users":            int(df["user_id"].nunique()) if "user_id" in cols else len(df),
        })
        if "productivity_score" in cols:
            stats["min_productivity"] = round(float(df["productivity_score"].min()), 1)
            stats["max_productivity"] = round(float(df["productivity_score"].max()), 1)
        return stats

    # ── Format B: survey ─────────────────────────────────────────────────────
    SURVEY_MAP = {
        "Age Group": "age_group", "Gender": "gender",
        "Education Level": "education", "Occupation": "occupation",
        "Average Screen Time": "screen_time", "Device": "device",
        "Screen Activity": "activity", "App Category": "app_category",
        "Screen Time Period": "period",
    }
    df2 = df.rename(columns={k: v for k, v in SURVEY_MAP.items() if k in cols})
    c2  = set(df2.columns)

    def top2(c): return str(df2[c].value_counts().idxmax()) if c in c2 else "N/A"

    if "screen_time" in c2:
        stats["most_common_screen_time_range"] = top2("screen_time")
        high_vals = {"More than 10", "10-Aug", "8-10"}
        stats["pct_high_screen_time"] = round(
            float(df2["screen_time"].isin(high_vals).mean() * 100), 1
        )

    for col in ["age_group","gender","occupation","device","app_category","activity","period","education"]:
        if col in c2:
            stats[f"top_{col}"]   = top2(col)
            stats[f"n_{col}"]     = int(df2[col].value_counts().iloc[0]) if col in c2 else 0

    # Distribution summaries
    if "app_category" in c2:
        def shorten(n):
            for k in ("Social Media","Streaming","Productivity","Messaging","Gaming"):
                if k.lower() in str(n).lower(): return k
            return str(n)
        df2["_app"] = df2["app_category"].apply(shorten)
        vc = df2["_app"].value_counts()
        stats["app_category_breakdown"] = {k: int(v) for k,v in vc.head(5).items()}

    if "activity" in c2:
        vc = df2["activity"].value_counts(normalize=True)
        stats["pct_entertainment"] = round(
            float(vc[vc.index.str.contains("Entertainment", na=False)].sum() * 100), 1
        )

    return stats

    # ── Format C: LLM instruction/response ───────────────────────────────────
    # (falls through to survey extraction after parsing — handled above)


def _extract_llm_stats(df: pd.DataFrame) -> dict:
    """Parse instruction/response format into stats."""
    import re as _re
    stats: dict = {"total_records": len(df)}

    def field(text, label):
        m = _re.search(rf"{label}:\s*(.+?)\.", str(text))
        return m.group(1).strip() if m else ""

    productivity_counts: dict = {}
    attention_counts:    dict = {}
    device_counts:       dict = {}
    occupation_counts:   dict = {}

    for _, row in df.iterrows():
        inst = str(row.get("instruction",""))
        resp = str(row.get("response",""))

        dev_m = _re.search(r"uses (Smartphone|Laptop/PC|Tablet|Television)", inst)
        if dev_m:
            d = dev_m.group(1)
            device_counts[d] = device_counts.get(d, 0) + 1

        occ_m = _re.search(r"(Student|Professional) with", inst)
        if occ_m:
            o = occ_m.group(1)
            occupation_counts[o] = occupation_counts.get(o, 0) + 1

        prod = field(resp, "Productivity level")
        if prod:
            key = "Extremely Productive" if "Extremely" in prod \
                  else "Moderately Productive" if "Moderately" in prod \
                  else "Unproductive" if "Unproductive" in prod else prod
            productivity_counts[key] = productivity_counts.get(key, 0) + 1

        attn = field(resp, "Attention span")
        if attn:
            attention_counts[attn] = attention_counts.get(attn, 0) + 1

    stats["top_device"]      = max(device_counts, key=device_counts.get) if device_counts else "N/A"
    stats["top_occupation"]  = max(occupation_counts, key=occupation_counts.get) if occupation_counts else "N/A"
    stats["productivity_distribution"] = productivity_counts
    stats["attention_distribution"]    = attention_counts
    stats["device_breakdown"]          = device_counts
    stats["occupation_breakdown"]      = occupation_counts
    return stats


# ── Public entry point ────────────────────────────────────────────────────────

def run_pipeline(df: pd.DataFrame) -> dict:
    """
    Build initial state, compile and invoke the LangGraph pipeline,
    return structured result for the API response.
    """
    # Choose extractor based on dataset format
    if "instruction" in df.columns and "response" in df.columns:
        raw_stats = _extract_llm_stats(df)
    else:
        raw_stats = _extract_stats(df)

    initial_state: StoryState = {
        "raw_stats":        raw_stats,
        "analysis":         "",
        "draft":            "",
        "moderated_draft":  "",
        "quality_score":    0.0,
        "quality_feedback": "",
        "final_story":      "",
        "iteration":        0,
        "agent_trace":      [],
    }

    graph  = _build_graph()
    app    = graph.compile()
    result = app.invoke(initial_state)

    return {
        "story":         result["final_story"],
        "quality_score": result["quality_score"],
        "iterations":    result["iteration"],
        "agent_trace":   result["agent_trace"],
        "metadata": {
            "model":          "llama3.1:8b",
            "max_iterations": MAX_ITERATIONS,
            "threshold":      QUALITY_THRESHOLD,
            "agents_run":     len(result["agent_trace"]),
            "dataset_format": (
                "llm_instruction" if "instruction" in df.columns
                else "numeric" if "total_screen_time_hours" in df.columns
                else "survey"
            ),
        },
    }
