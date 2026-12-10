"""
LLM client factory — supports:
  1. Gemini (default)   → LLM_PROVIDER=gemini  uses GEMINI_API_KEY
  2. Local Ollama       → LLM_PROVIDER=ollama  uses OLLAMA_BASE_URL
  3. HuggingFace        → LLM_PROVIDER=hf      uses HF_SPACE_URL + HF_TOKEN

All return a LangChain-compatible LLM so agents need no changes.
"""
from __future__ import annotations
from app.config import (
    OLLAMA_BASE_URL, OLLAMA_MODEL,
    HF_TOKEN, HF_SPACE_URL,
    GEMINI_API_KEY, GEMINI_MODEL,
    LLM_PROVIDER,
)


def get_llm(temperature: float = 0.7):
    if LLM_PROVIDER == "ollama":
        return _get_ollama_llm(temperature)
    if LLM_PROVIDER == "hf" and HF_SPACE_URL:
        return _get_hf_llm(temperature)
    # default → gemini
    return _get_gemini_llm(temperature)


def invoke_llm(llm, prompt: str) -> str:
    """Invoke LLM and always return a plain string (handles AIMessage and str)."""
    response = llm.invoke(prompt)
    if hasattr(response, "content"):
        return response.content.strip()
    return str(response).strip()


def _get_gemini_llm(temperature: float):
    """Google Gemini via langchain-google-genai."""
    from langchain_google_genai import ChatGoogleGenerativeAI
    return ChatGoogleGenerativeAI(
        model=GEMINI_MODEL,
        google_api_key=GEMINI_API_KEY,
        temperature=temperature,
        max_output_tokens=2048,
    )


def _get_ollama_llm(temperature: float):
    """Local Ollama."""
    from langchain_ollama import OllamaLLM
    return OllamaLLM(
        base_url=OLLAMA_BASE_URL,
        model=OLLAMA_MODEL,
        temperature=temperature,
    )


def _get_hf_llm(temperature: float):
    """HuggingFace Space via OpenAI-compat endpoint."""
    try:
        from langchain_community.chat_models import ChatOpenAI  # type: ignore
        base_url = HF_SPACE_URL.rstrip("/") + "/v1"
        return ChatOpenAI(
            model=OLLAMA_MODEL,
            base_url=base_url,
            api_key=HF_TOKEN or "hf-token",
            temperature=temperature,
            max_tokens=2048,
        )
    except Exception:
        return _get_gemini_llm(temperature)
