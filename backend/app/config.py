"""Central configuration — loaded from .env"""
import os
from dotenv import load_dotenv

load_dotenv()

# ── Supabase ──────────────────────────────────────────────────
SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY: str = os.getenv("SUPABASE_KEY", "")

# ── Gemini ────────────────────────────────────────────────────
GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL:   str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash-lite-preview-06-17")

# ── SCADS ─────────────────────────────────────────────────────
SCADS_BASE_URL: str = os.getenv("SCADS_BASE_URL", "https://llm.scads.ai/v1")
SCADS_API_KEY:  str = os.getenv("SCADS_API_KEY", "sk--Z4xfqIh0M54RuOYF56rTw")
SCADS_MODEL:    str = os.getenv("SCADS_MODEL",   "google/gemma-4-31B-it")

# ── Ollama (local fallback) ───────────────────────────────────
OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL:    str = os.getenv("OLLAMA_MODEL", "llama3.1:8b")

# ── HuggingFace ───────────────────────────────────────────────
HF_TOKEN:     str = os.getenv("HF_TOKEN", "")
HF_SPACE_URL: str = os.getenv("HF_SPACE_URL", "")

# ── LLM provider: "gemini" | "ollama" | "hf" ─────────────────
LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "gemini")
