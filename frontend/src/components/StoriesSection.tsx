import { useState, useRef } from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PdfUploader } from '@/components/PdfUploader'
import { streamStory } from '@/lib/api'
import { MOCK_BASIC_STORY } from '@/lib/mockData'
import { useChartContext } from '@/lib/chartContext'
import type { ChartSnapshot } from '@/hooks/useChartCapture'
import { downloadStoryAsPdf } from '@/lib/downloadPdf'
import {
  Sparkles, BookOpen, AlertCircle, WifiOff, Camera,
  RefreshCw, Download, CheckCircle2, Circle, Loader2,
} from 'lucide-react'

const DEFAULT_HUMAN_STORY = `No human story uploaded yet.\n\nClick the upload button above to add a PDF document. Its text will be extracted and shown here for comparison.`

const AGENT_STEPS = [
  'Data Analyst',
  'Insight Extractor',
  'Narrative Planner',
  'Story Writer',
  'Editor',
  'Fact Checker',
  'Tone Controller',
]

type AgentStatus = 'idle' | 'active' | 'done'

interface StoriesSectionProps {
  datasetId: string
  isDemo?: boolean
}

export function StoriesSection({ datasetId, isDemo = false }: StoriesSectionProps) {
  const [humanStory,    setHumanStory]    = useState(DEFAULT_HUMAN_STORY)
  const [humanFilename, setHumanFilename] = useState('')

  // Agentic AI state
  const [agenticStory,     setAgenticStory]     = useState('')
  const [agenticCharts,    setAgenticCharts]    = useState<ChartSnapshot[]>([])
  const [agenticStreaming, setAgenticStreaming]  = useState(false)
  const [agenticAgents,    setAgenticAgents]    = useState<AgentStatus[]>(AGENT_STEPS.map(() => 'idle'))

  // LLM Generator state
  const [llmStory,     setLlmStory]     = useState('')
  const [llmCharts,    setLlmCharts]    = useState<ChartSnapshot[]>([])
  const [llmStreaming, setLlmStreaming]  = useState(false)
  const [llmAgents,    setLlmAgents]    = useState<AgentStatus[]>(AGENT_STEPS.map(() => 'idle'))

  const [error, setError] = useState('')

  const agenticAbortRef = useRef<AbortController | null>(null)
  const llmAbortRef     = useRef<AbortController | null>(null)

  const { captureAndGet, captureAll, capturing } = useChartContext()
  const chartsAvailable = !!captureAndGet

  async function doCapture(): Promise<ChartSnapshot[]> {
    if (captureAndGet) return captureAndGet()
    if (captureAll) { await captureAll(); return [] }
    return []
  }

  function handlePdfExtracted(text: string, filename: string) {
    setHumanStory(text); setHumanFilename(filename)
  }
  function handlePdfClear() {
    setHumanStory(DEFAULT_HUMAN_STORY); setHumanFilename('')
  }

  // ── Agentic AI ─────────────────────────────────────────────────────────────
  async function handleAgentic() {
    setError('')
    setAgenticStory('')
    setAgenticStreaming(true)
    setAgenticAgents(AGENT_STEPS.map(() => 'idle'))

    if (isDemo) {
      for (let i = 0; i < AGENT_STEPS.length; i++) {
        setAgenticAgents(prev => prev.map((_, idx) => idx === i ? 'active' : idx < i ? 'done' : 'idle'))
        await sleep(300)
        setAgenticAgents(prev => prev.map((_, idx) => idx <= i ? 'done' : 'idle'))
      }
      await streamWords(MOCK_BASIC_STORY, setAgenticStory)
      setAgenticStreaming(false)
      return
    }

    const charts = await doCapture()
    setAgenticCharts(charts)
    agenticAbortRef.current = new AbortController()

    try {
      await streamStory('agentic', datasetId, (evt) => {
        if (evt.type === 'agent') {
          const idx = evt.step - 1
          setAgenticAgents(prev => prev.map((_, i) =>
            i < idx ? 'done' : i === idx ? 'active' : 'idle'
          ))
        } else if (evt.type === 'token') {
          setAgenticStory(prev => prev + evt.text)
        } else if (evt.type === 'done') {
          setAgenticAgents(AGENT_STEPS.map(() => 'done'))
        } else if (evt.type === 'error') {
          setError(`Agentic AI error: ${evt.message}`)
        }
      })
    } catch (e: unknown) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        setError(`Agentic AI error: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setAgenticStreaming(false)
    }
  }

  // ── LLM Generator ──────────────────────────────────────────────────────────
  async function handleLlm() {
    setError('')
    setLlmStory('')
    setLlmStreaming(true)
    setLlmAgents(AGENT_STEPS.map(() => 'idle'))

    if (isDemo) {
      for (let i = 0; i < AGENT_STEPS.length; i++) {
        setLlmAgents(prev => prev.map((_, idx) => idx === i ? 'active' : idx < i ? 'done' : 'idle'))
        await sleep(300)
        setLlmAgents(prev => prev.map((_, idx) => idx <= i ? 'done' : 'idle'))
      }
      await streamWords(MOCK_BASIC_STORY, setLlmStory)
      setLlmStreaming(false)
      return
    }

    const charts = await doCapture()
    setLlmCharts(charts)
    llmAbortRef.current = new AbortController()

    try {
      await streamStory('llm', datasetId, (evt) => {
        if (evt.type === 'agent') {
          const idx = evt.step - 1
          setLlmAgents(prev => prev.map((_, i) =>
            i < idx ? 'done' : i === idx ? 'active' : 'idle'
          ))
        } else if (evt.type === 'token') {
          setLlmStory(prev => prev + evt.text)
        } else if (evt.type === 'done') {
          setLlmAgents(AGENT_STEPS.map(() => 'done'))
        } else if (evt.type === 'error') {
          setError(`LLM Generator error: ${evt.message}`)
        }
      })
    } catch (e: unknown) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        setError(`LLM Generator error: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setLlmStreaming(false)
    }
  }

  const humanHasContent = humanFilename !== ''

  return (
    <div className="space-y-4">

      {isDemo && (
        <div className="flex items-start gap-3 rounded-lg border p-3 text-sm"
          style={{ backgroundColor: 'rgba(245,158,11,0.08)', borderColor: 'rgba(245,158,11,0.3)' }}>
          <WifiOff className="h-4 w-4 shrink-0 mt-0.5" style={{ color: '#f59e0b' }} />
          <span style={{ color: 'var(--text-2)' }}>
            <strong style={{ color: '#b45309' }}>Demo mode</strong> — streaming simulation active.
            Start FastAPI backend for live Gemini 3.5 Flash generation.
          </span>
        </div>
      )}

      {!isDemo && !chartsAvailable && (
        <div className="flex items-start gap-3 rounded-lg border p-3 text-sm"
          style={{ backgroundColor: 'rgba(99,102,241,0.06)', borderColor: 'rgba(99,102,241,0.25)' }}>
          <Camera className="h-4 w-4 shrink-0 mt-0.5" style={{ color: '#6366f1' }} />
          <span style={{ color: 'var(--text-2)' }}>
            <strong style={{ color: '#6366f1' }}>Tip:</strong> Visit <strong>Dashboard</strong> first to embed chart screenshots in the story.
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 rounded-lg border p-3"
          style={{ borderColor: 'rgba(239,68,68,0.3)', backgroundColor: 'rgba(239,68,68,0.07)' }}>
          <AlertCircle className="h-5 w-5 shrink-0" style={{ color: '#ef4444' }} />
          <p className="text-sm" style={{ color: '#ef4444' }}>{error}</p>
        </div>
      )}

      <Tabs defaultValue="human">
        <TabsList>
          <TabsTrigger value="human">
            <BookOpen className="h-3.5 w-3.5 mr-1.5" />Human Written
          </TabsTrigger>
          <TabsTrigger value="agentic">
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />Agentic AI
          </TabsTrigger>
          <TabsTrigger value="llm">
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />LLM Generator
          </TabsTrigger>
          <TabsTrigger value="compare">Compare</TabsTrigger>
        </TabsList>

        {/* ── HUMAN WRITTEN ── */}
        <TabsContent value="human">
          <div className="space-y-4">
            <PdfUploader onTextExtracted={handlePdfExtracted} onClear={handlePdfClear} filename={humanFilename} />
            <StoryCard
              title="Human Written Story"
              badge={humanHasContent ? <Badge variant="success">PDF Loaded</Badge> : <Badge variant="default">Awaiting Upload</Badge>}
              story={humanStory}
              muted={!humanHasContent}
            />
          </div>
        </TabsContent>

        {/* ── AGENTIC AI ── */}
        <TabsContent value="agentic">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border p-4"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'rgba(139,92,246,0.3)' }}>
              <div>
                <p className="font-semibold text-sm" style={{ color: 'var(--text-1)' }}>Agentic AI Story</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
                  7-role pipeline · Gemini 3.5 Flash · real-time token streaming{!isDemo && ' · charts embedded'}
                </p>
              </div>
              <Button onClick={handleAgentic} loading={agenticStreaming || (capturing && !isDemo)} size="md"
                style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none' }}>
                {agenticStreaming
                  ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating…</>
                  : agenticStory
                    ? <><RefreshCw className="h-4 w-4" /> Regenerate</>
                    : <><Sparkles className="h-4 w-4" /> Generate Story</>}
              </Button>
            </div>

            <AgentPipeline agents={AGENT_STEPS} statuses={agenticAgents} />

            {(agenticStory || agenticStreaming) ? (
              <StreamingStoryCard
                title="Agentic AI Story"
                badge={<Badge variant="default">Agentic AI · Gemini 3.5 Flash{isDemo ? ' (demo)' : ''}</Badge>}
                story={agenticStory} streaming={agenticStreaming} charts={agenticCharts}
                onDownload={agenticStory ? () => downloadStoryAsPdf({
                  title: 'Agentic AI Story', story: agenticStory,
                  charts: agenticCharts, filename: 'storymind_agentic_ai_story',
                }) : undefined}
              />
            ) : (
              <EmptyState label='Click "Generate Story" to run the live Agentic AI pipeline via Gemini 3.5 Flash'
                icon={<Sparkles className="h-6 w-6" />} />
            )}
          </div>
        </TabsContent>

        {/* ── LLM GENERATOR ── */}
        <TabsContent value="llm">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border p-4"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'rgba(139,92,246,0.3)' }}>
              <div>
                <p className="font-semibold text-sm" style={{ color: 'var(--text-1)' }}>LLM Generator Story</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
                  Richer stats (all columns + sample rows) · Gemini 3.5 Flash · real-time token streaming{!isDemo && ' · charts embedded'}
                </p>
              </div>
              <Button onClick={handleLlm} loading={llmStreaming || (capturing && !isDemo)} size="md"
                style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none' }}>
                {llmStreaming
                  ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating…</>
                  : llmStory
                    ? <><RefreshCw className="h-4 w-4" /> Regenerate</>
                    : <><Sparkles className="h-4 w-4" /> Generate Story</>}
              </Button>
            </div>

            <AgentPipeline agents={AGENT_STEPS} statuses={llmAgents} />

            {(llmStory || llmStreaming) ? (
              <StreamingStoryCard
                title="LLM Generator Story"
                badge={<Badge variant="default">LLM Generator · Gemini 3.5 Flash{isDemo ? ' (demo)' : ''}</Badge>}
                story={llmStory} streaming={llmStreaming} charts={llmCharts}
                onDownload={llmStory ? () => downloadStoryAsPdf({
                  title: 'LLM Generator Story', story: llmStory,
                  charts: llmCharts, filename: 'storymind_llm_generator_story',
                }) : undefined}
              />
            ) : (
              <EmptyState label='Click "Generate Story" to run the live LLM Generator pipeline via Gemini 3.5 Flash'
                icon={<Sparkles className="h-6 w-6" />} />
            )}
          </div>
        </TabsContent>

        {/* ── COMPARE ── */}
        <TabsContent value="compare">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            <StoryCard
              title="Human Written"
              badge={humanHasContent ? <Badge variant="success">PDF · {humanFilename}</Badge> : <Badge variant="default">No PDF uploaded</Badge>}
              story={humanStory} muted={!humanHasContent}
              action={!humanHasContent
                ? <PdfUploader onTextExtracted={handlePdfExtracted} onClear={handlePdfClear} filename={humanFilename} />
                : undefined}
            />
            {llmStory ? (
              <StoryCard title="LLM Generator Story" badge={<Badge variant="default">LLM Generator · Gemini 3.5 Flash</Badge>} story={llmStory} />
            ) : agenticStory ? (
              <StoryCard title="Agentic AI Story" badge={<Badge variant="default">Agentic AI · Gemini 3.5 Flash</Badge>} story={agenticStory} />
            ) : (
              <EmptyState label="Generate a story in the Agentic AI or LLM Generator tab first"
                icon={<Sparkles className="h-6 w-6" />} />
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ── Agent Pipeline ────────────────────────────────────────────────────────────

function AgentPipeline({ agents, statuses }: { agents: string[]; statuses: AgentStatus[] }) {
  return (
    <div className="rounded-xl border p-4 space-y-3"
      style={{ borderColor: 'rgba(139,92,246,0.2)', backgroundColor: 'rgba(139,92,246,0.04)' }}>
      <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-3)' }}>
        Pipeline Progress
      </p>
      <div className="flex flex-wrap gap-2">
        {agents.map((agent, i) => {
          const status = statuses[i]
          return (
            <div key={agent}
              className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-300"
              style={{
                borderColor:     status === 'done' ? 'rgba(16,185,129,0.4)' : status === 'active' ? 'rgba(139,92,246,0.6)' : 'var(--border)',
                backgroundColor: status === 'done' ? 'rgba(16,185,129,0.1)' : status === 'active' ? 'rgba(139,92,246,0.15)' : 'transparent',
                color:           status === 'done' ? '#10b981' : status === 'active' ? '#a855f7' : 'var(--text-3)',
                transform:       status === 'active' ? 'scale(1.05)' : 'scale(1)',
              }}>
              {status === 'done'   && <CheckCircle2 className="h-3.5 w-3.5" />}
              {status === 'active' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {status === 'idle'   && <Circle className="h-3.5 w-3.5 opacity-30" />}
              {agent}
              {i < agents.length - 1 && <span className="ml-1 opacity-30">→</span>}
            </div>
          )
        })}
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(139,92,246,0.15)' }}>
        <div className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${(statuses.filter(s => s === 'done').length / agents.length) * 100}%`,
            background: 'linear-gradient(90deg,#7c3aed,#a855f7)',
          }} />
      </div>
    </div>
  )
}

// ── Streaming Story Card ──────────────────────────────────────────────────────

function StreamingStoryCard({ title, badge, story, streaming, charts = [], onDownload }: {
  title: string; badge?: React.ReactNode; story: string
  streaming: boolean; charts?: ChartSnapshot[]; onDownload?: () => void
}) {
  const paragraphs = story.split('\n\n').map(p => p.trim()).filter(Boolean)
  const step = charts.length > 0 ? Math.max(1, Math.floor(paragraphs.length / charts.length)) : 999

  return (
    <div className="rounded-xl border p-6 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <h4 className="font-bold text-lg" style={{ color: 'var(--text-1)' }}>{title}</h4>
        <div className="flex items-center gap-2 flex-wrap">
          {badge}
          {streaming && (
            <span className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full"
              style={{ backgroundColor: 'rgba(139,92,246,0.15)', color: '#a855f7' }}>
              <span className="h-1.5 w-1.5 rounded-full bg-purple-400 animate-pulse" />
              Live
            </span>
          )}
          {onDownload && !streaming && (
            <button onClick={onDownload} title="Download as PDF"
              className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all hover:opacity-80"
              style={{ borderColor: 'rgba(99,102,241,0.4)', color: '#6366f1', backgroundColor: 'rgba(99,102,241,0.08)' }}>
              <Download className="h-3.5 w-3.5" />Download PDF
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {paragraphs.length > 0 ? (
          paragraphs.map((para, i) => (
            <div key={i}>
              <p className="leading-relaxed text-base" style={{ color: 'var(--text-2)' }}>
                {para}
                {streaming && i === paragraphs.length - 1 && (
                  <span className="inline-block w-0.5 h-4 ml-0.5 rounded-sm animate-pulse"
                    style={{ backgroundColor: '#a855f7', verticalAlign: 'middle' }} />
                )}
              </p>
              {charts.length > 0 && (i + 1) % step === 0 && charts[Math.floor((i + 1) / step) - 1] && (
                <ChartEmbed snapshot={charts[Math.floor((i + 1) / step) - 1]} />
              )}
            </div>
          ))
        ) : streaming ? (
          <div className="flex items-center gap-2" style={{ color: 'var(--text-3)' }}>
            <Loader2 className="h-4 w-4 animate-spin" style={{ color: '#a855f7' }} />
            <span className="text-sm">Waiting for first tokens…</span>
          </div>
        ) : null}
      </div>

      {charts.slice(Math.floor(paragraphs.length / step)).map(snap => <ChartEmbed key={snap.id} snapshot={snap} />)}

      {!streaming && charts.length === 0 && story && (
        <p className="text-xs italic flex items-center gap-1.5 pt-1" style={{ color: 'var(--text-3)' }}>
          <Camera className="h-3.5 w-3.5" />
          Connect the backend to embed live dashboard charts in the story
        </p>
      )}
    </div>
  )
}

// ── Shared ────────────────────────────────────────────────────────────────────

function ChartEmbed({ snapshot }: { snapshot: ChartSnapshot }) {
  return (
    <div className="my-5 rounded-xl overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
      <div className="px-4 py-2 text-xs font-semibold uppercase tracking-wider flex items-center gap-2"
        style={{ backgroundColor: 'rgba(99,102,241,0.08)', color: 'var(--text-2)', borderBottom: '1px solid var(--border)' }}>
        <Camera className="h-3.5 w-3.5" style={{ color: '#6366f1' }} />
        {snapshot.title}
      </div>
      <img src={snapshot.dataUrl} alt={snapshot.title} className="w-full block" style={{ backgroundColor: 'var(--bg-card)' }} />
    </div>
  )
}

function StoryCard({ title, badge, story, muted = false, action }: {
  title: string; badge?: React.ReactNode; story: string; muted?: boolean; action?: React.ReactNode
}) {
  return (
    <div className="rounded-xl border p-5 space-y-3" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h4 className="font-semibold" style={{ color: 'var(--text-1)' }}>{title}</h4>
        {badge}
      </div>
      {action && <div>{action}</div>}
      <div className="prose max-w-none leading-relaxed" style={{ color: muted ? 'var(--text-3)' : 'var(--text-2)' }}>
        {story.split('\n\n').map((para, i) => (
          <p key={i} className="mb-3 last:mb-0 text-base">{para.trim()}</p>
        ))}
      </div>
    </div>
  )
}

function EmptyState({ label, icon }: { label: string; icon: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-12 text-center"
      style={{ borderColor: 'var(--border)' }}>
      <div className="flex h-14 w-14 items-center justify-center rounded-full"
        style={{ backgroundColor: 'rgba(99,102,241,0.08)', color: '#6366f1' }}>
        {icon}
      </div>
      <p className="text-sm max-w-xs" style={{ color: 'var(--text-2)' }}>{label}</p>
    </div>
  )
}

function sleep(ms: number) { return new Promise<void>(r => setTimeout(r, ms)) }

async function streamWords(text: string, setter: React.Dispatch<React.SetStateAction<string>>) {
  const words = text.split(' ')
  for (const word of words) {
    setter(prev => prev + (prev ? ' ' : '') + word)
    await sleep(28)
  }
}
