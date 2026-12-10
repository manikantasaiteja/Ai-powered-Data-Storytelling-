"""
LLM client factory — supports:
  1. Local Ollama  (default, offline-capable)  → LLM_PROVIDER=ollama
  2. HuggingFace Spaces via OpenAI-compat API  → LLM_PROVIDER=hf

Both return a LangChain-compatible LLM object so agents need no changes.

Current active model: llama3.1:8b
"""
from __future__ import annotations
from app.config import (
    OLLAMA_BASE_URL, OLLAMA_MODEL,
    HF_TOKEN, HF_SPACE_URL, LLM_PROVIDER,
)


def get_llm(temperature: float = 0.7):
    """
    Return the configured LLM.

    Priority:
      - If LLM_PROVIDER=hf AND HF_SPACE_URL is set → HF Spaces (OpenAI-compat)
      - Otherwise                                   → Local Ollama
    """
    if LLM_PROVIDER == "hf" and HF_SPACE_URL:
        return _get_hf_llm(temperature)
    return _get_ollama_llm(temperature)


def _get_ollama_llm(temperature: float):
    """Local Ollama — llama3.1:8b running at localhost:11434"""
    from langchain_ollama import OllamaLLM
    return OllamaLLM(
        base_url=OLLAMA_BASE_URL,
        model=OLLAMA_MODEL,
        temperature=temperature,
    )


def _get_hf_llm(temperature: float):
    """
    HuggingFace Space via OpenAI-compatible /v1/chat/completions endpoint.
    Many HF Spaces (e.g. TGI, vLLM) expose this endpoint.
    Falls back to Ollama if connection fails.
    """
    try:
        from langchain_community.chat_models import ChatOpenAI  # type: ignore

        # HF Spaces expose OpenAI-compat API at <space_url>/v1
        base_url = HF_SPACE_URL.rstrip("/") + "/v1"

        return ChatOpenAI(
            model=OLLAMA_MODEL,          # model name expected by the Space
            base_url=base_url,
            api_key=HF_TOKEN or "hf-token",
            temperature=temperature,
            max_tokens=2048,
        )
    except Exception:
        # If HF Space not reachable, fall back to local Ollama silently
        return _get_ollama_llm(temperature)
