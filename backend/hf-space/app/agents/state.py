"""
Shared LangGraph state — flows through every agent node.

Architecture steps represented:
  raw_stats      → Step 2: Data Analysis Agent input
  analysis       → Step 2: Data Analysis Agent output
  draft          → Step 4: Story Drafter output
  moderated_draft→ Step 5: Emotional Moderator output
  quality_score  → Step 6: Fact Checker & Quality Evaluator output
  quality_feedback
  final_story    → Step 7: Refinement Loop output / Step 8: stored
  iteration      → Step 7: loop counter (max 3)
  agent_trace    → UI: pipeline visualisation
"""
from typing import TypedDict, Any


class StoryState(TypedDict):
    raw_stats:        dict[str, Any]
    analysis:         str
    draft:            str
    moderated_draft:  str
    quality_score:    float
    quality_feedback: str
    final_story:      str
    iteration:        int
    agent_trace:      list[dict[str, Any]]
