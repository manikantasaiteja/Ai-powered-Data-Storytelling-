"""
Step 8 – Final Storage helper.
Supabase client singleton. Falls back gracefully when credentials not set.
"""
from __future__ import annotations
from supabase import create_client, Client
from app.config import SUPABASE_URL, SUPABASE_KEY

_client: Client | None = None


def get_supabase() -> Client:
    global _client
    if _client is None:
        if not SUPABASE_URL or not SUPABASE_KEY:
            raise RuntimeError("SUPABASE_URL and SUPABASE_KEY must be set in .env")
        _client = create_client(SUPABASE_URL, SUPABASE_KEY)
    return _client


def save_story(dataset_id: str, story_type: str, story: str, quality_score: float = 0.0) -> None:
    """Persist a generated story to Supabase (Step 8). Silent on failure."""
    try:
        db = get_supabase()
        db.table("generated_stories").insert({
            "dataset_id":    dataset_id,
            "story_type":    story_type,   # "basic" | "agentic"
            "story":         story,
            "quality_score": quality_score,
        }).execute()
    except Exception:
        pass  # storage is optional — app continues without it


def save_dataset_rows(dataset_id: str, rows: list[dict]) -> None:
    """Persist uploaded CSV rows to Supabase (Step 1). Silent on failure."""
    try:
        db = get_supabase()
        db.table("screen_time_data").insert(
            [{"dataset_id": dataset_id, **r} for r in rows]
        ).execute()
    except Exception:
        pass
