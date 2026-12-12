import axios from 'axios'

// In dev: vite proxy forwards /api → localhost:8000
// In production build: VITE_API_URL points to the HF Space
const BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api'

export { BASE }

const api = axios.create({
  baseURL: BASE,
  timeout: 120_000,
})

// ── Types matching the new categorical dataset ─────────────────────────────

export interface DataSummary {
  total_rows: number
  // Screen time distribution
  screen_time_distribution: Array<{ range: string; count: number; pct: number }>
  // Breakdowns by category
  age_group_dist:    Array<{ name: string; count: number }>
  gender_dist:       Array<{ name: string; count: number }>
  device_dist:       Array<{ name: string; count: number }>
  app_category_dist: Array<{ name: string; count: number }>
  activity_dist:     Array<{ name: string; count: number }>
  period_dist:       Array<{ name: string; count: number }>
  occupation_dist:   Array<{ name: string; count: number }>
  education_dist:    Array<{ name: string; count: number }>
  // Cross-tabs
  screen_time_by_age:        Array<{ age: string; avg_score: number }>
  screen_time_by_occupation: Array<{ occupation: string; high_pct: number }>
  // Top facts
  top_age_group:    string
  top_device:       string
  top_app_category: string
  top_period:       string
  pct_high_usage:   number   // % with >8h screen time
  pct_entertainment: number  // % primarily entertainment
}

export interface StoryResponse {
  story: string
  type: 'basic' | 'agentic'
}

export interface AgenticStoryResponse {
  story: string
  quality_score: number
  iterations: number
  agent_trace: AgentStep[]
  metadata: Record<string, unknown>
}

export interface AgentStep {
  agent: string
  status: 'completed' | 'running' | 'pending'
  output_preview: string
  duration_ms: number
}

// ── API calls ──────────────────────────────────────────────────────────────

export async function uploadCSV(file: File): Promise<{ dataset_id: string; message: string; rows?: number; columns?: string[] }> {
  const form = new FormData()
  form.append('file', file)
  const res = await api.post('/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res.data
}

export async function fetchSummary(datasetId: string): Promise<DataSummary> {
  const res = await api.get(`/summary/${datasetId}`)
  return res.data
}

// ── Dynamic summary — works for any CSV ───────────────────────────────────

export interface DynamicChart {
  id: string
  title: string
  type: 'bar' | 'pie'
  data: Array<{ name?: string; range?: string; count: number }>
  x_key: string
  y_key: string
}

export interface DynamicStatCard {
  label: string
  value: string
  sub?: string
  type?: string
}

export interface DynamicSummary {
  dataset_id: string
  total_rows: number
  columns: string[]
  stat_cards: DynamicStatCard[]
  charts: DynamicChart[]
}

export async function fetchDynamicSummary(datasetId: string): Promise<DynamicSummary> {
  const res = await api.get(`/dynamic-summary/${datasetId}`)
  return res.data
}

export type PromptStyle = 'simple' | 'scads'

export async function generateBasicStory(
  datasetId: string,
  promptStyle: PromptStyle = 'simple'
): Promise<StoryResponse> {
  const res = await api.post('/story/basic', {
    dataset_id: datasetId,
    prompt_style: promptStyle,
  })
  return res.data
}

export async function generateScadsStory(datasetId: string): Promise<StoryResponse> {
  const res = await api.post('/story/scads', { dataset_id: datasetId })
  return res.data
}

export async function generateScadsBasicStory(datasetId: string): Promise<StoryResponse> {
  const res = await api.post('/story/scads/basic', { dataset_id: datasetId })
  return res.data
}

export async function generateAgenticStory(datasetId: string): Promise<AgenticStoryResponse> {
  const res = await api.post('/agentic/generate-story', { dataset_id: datasetId })
  return res.data
}

// ── Streaming SSE helpers ──────────────────────────────────────────────────

export type StreamEvent =
  | { type: 'agent'; agent: string; step: number; total: number }
  | { type: 'token'; text: string }
  | { type: 'done';  story: string }
  | { type: 'error'; message: string }

/**
 * Open an SSE stream for story generation.
 * Calls onEvent for every parsed event, returns when done/error.
 */
export async function streamStory(
  endpoint: 'agentic' | 'llm',
  datasetId: string,
  onEvent: (e: StreamEvent) => void,
): Promise<void> {
  const url = `${BASE}/story/stream/${endpoint}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataset_id: datasetId }),
  })

  if (!res.ok || !res.body) {
    throw new Error(`Stream request failed: ${res.status} ${res.statusText}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n\n')
    buffer = lines.pop() ?? ''   // keep incomplete chunk

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      try {
        const event = JSON.parse(trimmed.slice(5).trim()) as StreamEvent
        onEvent(event)
        if (event.type === 'done' || event.type === 'error') return
      } catch {
        // skip malformed line
      }
    }
  }
}
