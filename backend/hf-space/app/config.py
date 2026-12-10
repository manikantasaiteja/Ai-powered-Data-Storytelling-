"""Central configuration — loaded from .env"""
import os
from dotenv import load_dotenv

load_dotenv()

# ── Supabase ──────────────────────────────────────────────────
SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY: str = os.getenv("SUPABASE_KEY", "")

# ── Ollama (local) ────────────────────────────────────────────
OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL:    str = os.getenv("OLLAMA_MODEL", "llama3.1:8b")

# ── HuggingFace Spaces / Inference API ───────────────────────
HF_TOKEN:     str = os.getenv("HF_TOKEN", "")
HF_SPACE_URL: str = os.getenv("HF_SPACE_URL", "")

# ── LLM provider selection ────────────────────────────────────
# "ollama"  → use local Ollama (default, works offline)
# "hf"      → use HF Spaces or Inference API
LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "ollama")
