"""
FastAPI application — entry point.

Architecture (matches TU Dresden diagram):
  1. CSV Ingestion & Storage   → POST /api/upload
  2. Data Analysis             → GET  /api/summary/{dataset_id}
  3. Orchestrator (LangGraph)  → POST /api/agentic/generate-story
  4. Story Drafter (Basic)     → POST /api/story/basic
  5–7. Inside the LangGraph pipeline (agents/)
  8. Final Storage & React UI  → auto-saved to Supabase after generation
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import upload, summary, story, agentic
from app.routers import scads
from app.routers import stream
from app.routers import dynamic_summary

app = FastAPI(
    title="StoryMind API — Multi-Agent Data Storytelling",
    description="ReAct-style Multi-Agent Pipeline (LangGraph) for screen time data storytelling",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://ai.saiteja.cloud",
        "https://www.ai.saiteja.cloud",
        "https://ai-powered-data-storytelling.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router,           prefix="/api", tags=["1. CSV Ingestion & Storage"])
app.include_router(summary.router,          prefix="/api", tags=["2. Data Analysis"])
app.include_router(dynamic_summary.router,  prefix="/api", tags=["2b. Dynamic Summary"])
app.include_router(story.router,            prefix="/api", tags=["4. Story Drafter – Basic"])
app.include_router(agentic.router,          prefix="/api", tags=["3+5+6+7+8. Agentic Pipeline"])
app.include_router(scads.router,            prefix="/api", tags=["SCADS AI Story"])
app.include_router(stream.router,           prefix="/api", tags=["Streaming SSE"])


@app.get("/api/health", tags=["Health"])
def health():
    return {"status": "ok", "version": "2.0.0", "architecture": "ReAct Multi-Agent LangGraph"}
