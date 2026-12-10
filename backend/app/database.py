"""
Optional storage helper — persists data to Supabase if credentials are set.
If SUPABASE_URL / SUPABASE_KEY are missing or invalid, all operations are no-ops.
"""
from __future__ import annotations
from app.config import SUPABASE_URL, SUPABASE_KEY


def save_story(dataset_id: str, story_type: str, story: str, quality_score: float = 0.0) -> None:
    """Persist a generated story. Silent no-op if Supabase is not configured."""
    if not SUPABASE_URL or not SUPABASE_KEY or "your-project" in SUPABASE_URL:
        return
    try:
        from supabase import create_client
        db = create_client(SUPABASE_URL, SUPABASE_KEY)
        db.table("generated_stories").insert({
            "dataset_id":    dataset_id,
            "story_type":    story_type,
            "story":         story,
            "quality_score": quality_score,
        }).execute()
    except Exception:
        pass


def save_dataset_rows(dataset_id: str, rows: list[dict]) -> None:
    """Persist uploaded CSV rows. Silent no-op if Supabase is not configured."""
    if not SUPABASE_URL or not SUPABASE_KEY or "your-project" in SUPABASE_URL:
        return
    try:
        from supabase import create_client
        db = create_client(SUPABASE_URL, SUPABASE_KEY)
        db.table("screen_time_data").insert(
            [{"dataset_id": dataset_id, **r} for r in rows]
        ).execute()
    except Exception:
        pass
