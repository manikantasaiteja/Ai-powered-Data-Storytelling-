import { useState } from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AgentTrace } from '@/components/AgentTrace'
import { PdfUploader } from '@/components/PdfUploader'
import { generateBasicStory, generateAgenticStory, generateScadsStory } from '@/lib/api'
import type { AgenticStoryResponse, PromptStyle } from '@/lib/api'
import { MOCK_AGENTIC, MOCK_BASIC_STORY } from '@/lib/mockData'
import { useChartContext } from '@/lib/chartContext'
import type { ChartSnapshot } from '@/hooks/useChartCapture'
import { downloadStoryAsPdf } from '@/lib/downloadPdf'
import { Sparkles, Zap, BookOpen, AlertCircle, WifiOff, Camera, RefreshCw, Download } from 'lucide-react'

const DEFAULT_HUMAN_STORY = `No human story uploaded yet.\n\nClick the upload button above to add a PDF document. Its text will be extracted and shown here for comparison.`

const PROMPT_STYLES: { value: PromptStyle; label: string; description: string }[] = [
  {
    value: 'simple',
    label: 'Simple',
    description: '3-paragraph narrative with key findings and a recommendation',
  },
  {
    value: 'scads',
    label: 'SCADS AI',
    description: 'Multi-role pipeline: Analyst → Planner → Writer → Editor → Fact Checker',
  },
]

interface StoriesSectionProps {
  datasetId: string
  isDemo?: boolean
}

export function StoriesSection({ datasetId, isDemo = false }: StoriesSectionProps) {
  const [humanStory,     setHumanStory]     = useState(DEFAULT_HUMAN_STORY)
  const [humanFilename,  setHumanFilename]  = useState('')
  const [basicStory,     setBasicStory]     = useState(isDemo ? MOCK_BASIC_STORY : '')
  const [basicCharts,    setBasicCharts]    = useState<ChartSnapshot[]>([])
  const [promptStyle,    setPromptStyle]    = useState<PromptStyle>('simple')
  const [agenticResult,  setAgenticResult]  = useState<AgenticStoryResponse | null>(isDemo ? MOCK_AGENTIC : null)
  const [agenticCharts,  setAgenticCharts]  = useState<ChartSnapshot[]>([])
  const [loadingBasic,   setLoadingBasic]   = useState(false)
  const [loadingAgentic, setLoadingAgentic] = useState(false)
  const [error, setError] = useState('')

  // SCADS
  const [scadsStory,   setScadsStory]   = useState('')
  const [scadsCharts,  setScadsCharts]  = useState<ChartSnapshot[]>([])
  const [loadingScads, setLoadingScads] = useState(false)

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

  async function handleBasic() {
    setError('')
    if (isDemo) {
      // demo: just show the mock story instantly
      setBasicStory(MOCK_BASIC_STORY)
      return
    }
    setLoadingBasic(true)
    try {
      const [res, charts] = await Promise.all([generateBasicStory(datasetId, promptStyle), doCapture()])
      setBasicStory(res.story); setBasicCharts(charts)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      const detail = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(`Failed to generate basic story: ${detail || msg}`)
    }
    finally { setLoadingBasic(false) }
  }

  async function handleAgentic() {
    setError('')
    if (isDemo) {
      // demo: just show the mock agentic result instantly
      setAgenticResult(MOCK_AGENTIC)
      return
    }
    setLoadingAgentic(true)
    try {
      const [res, charts] = await Promise.all([generateAgenticStory(datasetId), doCapture()])
      setAgenticResult(res); setAgenticCharts(charts)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      const detail = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(`Failed to generate agentic story: ${detail || msg}`)
    }
    finally { setLoadingAgentic(false) }
  }

  const humanHasContent = humanFilename !== ''

  async function handleScads() {
    setError('')
    if (isDemo) { setScadsStory(MOCK_BASIC_STORY); return }
    setLoadingScads(true)
    try {
      const [res, charts] = await Promise.all([generateScadsStory(datasetId), doCapture()])
      setScadsStory(res.story); setScadsCharts(charts)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      const detail = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(`SCADS AI error: ${detail || msg}`)
    } finally { setLoadingScads(false) }
  }

  return (
    <div className="space-y-4">

      {/* Demo notice */}
      {isDemo && (
        <div className="flex items-start gap-3 rounded-lg border p-3 text-sm"
          style={{ backgroundColor: 'rgba(245,158,11,0.08)', borderColor: 'rgba(245,158,11,0.3)' }}>
          <WifiOff className="h-4 w-4 shrink-0 mt-0.5" style={{ color: '#f59e0b' }} />
          <span style={{ color: 'var(--text-2)' }}>
            <strong style={{ color: '#b45309' }}>Demo mode</strong> — showing pre-generated stories.
            Start FastAPI + Ollama to generate real AI stories.
          </span>
        </div>
      )}

      {/* Charts not available hint */}
      {!isDemo && !chartsAvailable && (
        <div className="flex items-start gap-3 rounded-lg border p-3 text-sm"
          style={{ backgroundColor: 'rgba(99,102,241,0.06)', borderColor: 'rgba(99,102,241,0.25)' }}>
          <Camera className="h-4 w-4 shrink-0 mt-0.5" style={{ color: '#6366f1' }} />
          <span style={{ color: 'var(--text-2)' }}>
            <strong style={{ color: '#6366f1' }}>Tip:</strong> Visit the <strong>Dashboard</strong> tab first to enable chart screenshots embedded in the story.
          </span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border p-3"
          style={{ borderColor: 'rgba(239,68,68,0.3)', backgroundColor: 'rgba(239,68,68,0.07)' }}>
          <AlertCircle className="h-5 w-5 shrink-0" style={{ color: '#ef4444' }} />
          <p className="text-sm" style={{ color: '#ef4444' }}>{error}</p>
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="human">
        <TabsList>
          <TabsTrigger value="human">
            <BookOpen className="h-3.5 w-3.5 mr-1.5" />Human Written
          </TabsTrigger>
          <TabsTrigger value="basic">
            <Zap className="h-3.5 w-3.5 mr-1.5" />AI Basic
          </TabsTrigger>
          <TabsTrigger value="scads">
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />SCADS AI
          </TabsTrigger>
          <TabsTrigger value="agentic">
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />AI Agentic
          </TabsTrigger>
          <TabsTrigger value="compare">Compare</TabsTrigger>
        </TabsList>

        {/* ── HUMAN WRITTEN ── */}
        <TabsContent value="human">
          <div className="space-y-4">
            <PdfUploader
              onTextExtracted={handlePdfExtracted}
              onClear={handlePdfClear}
              filename={humanFilename}
            />
            <StoryCard
              title="Human Written Story"
              badge={humanHasContent ? <Badge variant="success">PDF Loaded</Badge> : <Badge variant="default">Awaiting Upload</Badge>}
              story={humanStory}
              muted={!humanHasContent}
            />
          </div>
        </TabsContent>

        {/* ── AI BASIC ── */}
        <TabsContent value="basic">
          <div className="space-y-4">
            {/* ── GENERATE BUTTON ── */}
            <div className="flex flex-col gap-3 rounded-xl border p-4"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>

              {/* Top row: label + generate button */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm" style={{ color: 'var(--text-1)' }}>
                    Basic AI Story
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
                    {promptStyle === 'scads'
                      ? 'SCADS multi-role pipeline: Analyst → Planner → Writer → Editor → Fact Checker'
                      : 'Single-prompt generation'}
                    {!isDemo && ' · Dashboard charts will be embedded'}
                  </p>
                </div>
                <Button
                  onClick={handleBasic}
                  loading={loadingBasic || (capturing && !isDemo)}
                  variant="secondary"
                  size="md"
                >
                  {basicStory
                    ? <><RefreshCw className="h-4 w-4" /> {isDemo ? 'Reload Story' : 'Regenerate'}</>
                    : <><Zap className="h-4 w-4" /> {isDemo ? 'View Basic Story' : 'Generate Story'}</>
                  }
                </Button>
              </div>

              {/* Prompt style selector */}
              {!isDemo && (
                <div className="flex items-center gap-3 pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-xs font-medium shrink-0" style={{ color: 'var(--text-3)' }}>
                    Prompt style:
                  </span>
                  <div className="flex gap-2 flex-wrap">
                    {PROMPT_STYLES.map(s => (
                      <button
                        key={s.value}
                        onClick={() => setPromptStyle(s.value)}
                        title={s.description}
                        className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all"
                        style={promptStyle === s.value ? {
                          backgroundColor: 'rgba(99,102,241,0.15)',
                          borderColor: 'rgba(99,102,241,0.6)',
                          color: '#6366f1',
                        } : {
                          backgroundColor: 'transparent',
                          borderColor: 'var(--border)',
                          color: 'var(--text-2)',
                        }}
                      >
                        {s.value === 'scads' && <Sparkles className="h-3 w-3" />}
                        {s.value === 'simple' && <Zap className="h-3 w-3" />}
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs italic hidden sm:block" style={{ color: 'var(--text-3)' }}>
                    {PROMPT_STYLES.find(s => s.value === promptStyle)?.description}
                  </span>
                </div>
              )}
            </div>

            {basicStory ? (
              <InteractiveStoryCard
                title="Basic AI Story"
                badge={<Badge variant="default">
                  {promptStyle === 'scads' ? '✦ SCADS AI · Multi-Role' : 'Single Prompt'}
                  {isDemo ? ' (demo)' : ''}
                </Badge>}
                story={basicStory}
                charts={basicCharts}
                onDownload={() => downloadStoryAsPdf({
                  title: promptStyle === 'scads' ? 'SCADS AI Story' : 'AI Basic Story',
                  story: basicStory,
                  charts: basicCharts,
                  filename: `storymind_${promptStyle}_story`,
                })}
              />
            ) : (
              <EmptyState
                label={isDemo ? 'Click "View Story" above to see the basic AI story' : 'Click "Generate Story" above to create an AI narrative from your data'}
                icon={<Zap className="h-6 w-6" />}
              />
            )}
          </div>
        </TabsContent>

        {/* ── SCADS AI ── */}
        <TabsContent value="scads">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border p-4"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'rgba(139,92,246,0.3)' }}>
              <div>
                <p className="font-semibold text-sm" style={{ color: 'var(--text-1)' }}>
                  SCADS AI Story
                </p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
                  Multi-role pipeline via SCADS LLM · google/gemma-4-31B-it
                  {!isDemo && ' · Dashboard charts will be embedded'}
                </p>
              </div>
              <Button
                onClick={handleScads}
                loading={loadingScads || (capturing && !isDemo)}
                size="md"
                style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none' }}
              >
                {scadsStory
                  ? <><RefreshCw className="h-4 w-4" /> Regenerate</>
                  : <><Sparkles className="h-4 w-4" /> Generate Story</>
                }
              </Button>
            </div>

            {/* Role pipeline diagram */}
            <div className="rounded-lg border p-3 flex flex-wrap gap-1.5 items-center text-xs"
              style={{ borderColor: 'rgba(139,92,246,0.2)', backgroundColor: 'rgba(139,92,246,0.04)' }}>
              {['Data Analyst','Insight Extractor','Narrative Planner','Story Writer','Editor','Fact Checker','Tone Controller'].map((role, i, arr) => (
                <span key={role} className="flex items-center gap-1.5">
                  <span className="rounded px-2 py-1 font-medium border"
                    style={{ borderColor: 'rgba(139,92,246,0.35)', backgroundColor: 'rgba(139,92,246,0.1)', color: '#7c3aed' }}>
                    {role}
                  </span>
                  {i < arr.length - 1 && <span style={{ color: 'var(--text-3)' }}>→</span>}
                </span>
              ))}
            </div>

            {scadsStory ? (
              <InteractiveStoryCard
                title="SCADS AI Story"
                badge={<Badge variant="default">SCADS · gemma-4-31B-it{isDemo ? ' (demo)' : ''}</Badge>}
                story={scadsStory}
                charts={scadsCharts}
                onDownload={() => downloadStoryAsPdf({
                  title: 'SCADS AI Story',
                  story: scadsStory,
                  charts: scadsCharts,
                  filename: 'storymind_scads_story',
                })}
              />
            ) : (
              <EmptyState
                label='Click "Generate Story" above to run the SCADS multi-role pipeline'
                icon={<Sparkles className="h-6 w-6" />}
              />
            )}
          </div>
        </TabsContent>

        {/* ── AI AGENTIC ── */}
        <TabsContent value="agentic">
          <div className="space-y-4">
            {/* ── GENERATE BUTTON ── */}
            <div className="flex items-center justify-between gap-4 rounded-xl border p-4"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'rgba(99,102,241,0.3)' }}>
              <div>
                <p className="font-semibold text-sm" style={{ color: 'var(--text-1)' }}>
                  Agentic AI Story
                </p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
                  5-agent LangGraph pipeline with refinement loop (max 3 iterations)
                  {!isDemo && ' · Dashboard charts will be embedded'}
                </p>
              </div>
              <Button
                onClick={handleAgentic}
                loading={loadingAgentic || (capturing && !isDemo)}
                size="md"
              >
                {agenticResult
                  ? <><RefreshCw className="h-4 w-4" /> {isDemo ? 'Reload Story' : 'Regenerate'}</>
                  : <><Sparkles className="h-4 w-4" /> {isDemo ? 'View Agentic Story' : 'Generate Story'}</>
                }
              </Button>
            </div>

            {agenticResult ? (
              <div className="space-y-5">
                <InteractiveStoryCard
                  title="Agentic AI Story"
                  badge={
                    <div className="flex items-center gap-2">
                      <Badge variant="success">Multi-Agent{isDemo ? ' (demo)' : ''}</Badge>
                      <Badge variant={agenticResult.quality_score >= 8 ? 'success' : 'warning'}>
                        Quality {agenticResult.quality_score}/10
                      </Badge>
                    </div>
                  }
                  story={agenticResult.story}
                  charts={agenticCharts}
                  onDownload={() => downloadStoryAsPdf({
                    title: 'Agentic AI Story',
                    story: agenticResult.story,
                    charts: agenticCharts,
                    qualityScore: agenticResult.quality_score,
                    filename: 'storymind_agentic_story',
                  })}
                />
                {/* Agent trace */}
                <div className="rounded-xl border p-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
                  <h4 className="text-sm font-semibold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ color: 'var(--text-2)' }}>
                    <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                    Agent Pipeline Trace
                  </h4>
                  <AgentTrace
                    steps={agenticResult.agent_trace}
                    iterations={agenticResult.iterations}
                    qualityScore={agenticResult.quality_score}
                  />
                </div>
              </div>
            ) : (
              <EmptyState
                label={isDemo ? 'Click "View Story" above to see the agentic AI story' : 'Click "Generate Story" above to run the full multi-agent pipeline'}
                icon={<Sparkles className="h-6 w-6" />}
              />
            )}
          </div>
        </TabsContent>

        {/* ── COMPARE ── */}
        <TabsContent value="compare">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {/* Human side */}
            <StoryCard
              title="Human Written"
              badge={humanHasContent ? <Badge variant="success">PDF · {humanFilename}</Badge> : <Badge variant="default">No PDF uploaded</Badge>}
              story={humanStory}
              muted={!humanHasContent}
              action={!humanHasContent
                ? <PdfUploader onTextExtracted={handlePdfExtracted} onClear={handlePdfClear} filename={humanFilename} />
                : undefined}
            />
            {/* AI side */}
            {agenticResult ? (
              <StoryCard
                title="Agentic AI Story"
                badge={<Badge variant="success">Score: {agenticResult.quality_score}/10</Badge>}
                story={agenticResult.story}
              />
            ) : basicStory ? (
              <StoryCard title="Basic AI Story" badge={<Badge>Basic</Badge>} story={basicStory} />
            ) : (
              <EmptyState label="Generate an AI story in the AI Basic or AI Agentic tab first" icon={<Sparkles className="h-6 w-6" />} />
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

/* ── InteractiveStoryCard ─────────────────────────────────────────────────── */

function InteractiveStoryCard({ title, badge, story, charts = [], onDownload }: {
  title: string
  badge?: React.ReactNode
  story: string
  charts?: ChartSnapshot[]
  onDownload?: () => void
}) {
  const paragraphs = story.split('\n\n').map(p => p.trim()).filter(Boolean)
  const step = charts.length > 0 ? Math.max(1, Math.floor(paragraphs.length / charts.length)) : 999

  return (
    <div className="rounded-xl border p-6 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
      <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <h4 className="font-bold text-lg" style={{ color: 'var(--text-1)' }}>{title}</h4>
        <div className="flex items-center gap-2 flex-wrap">
          {badge}
          {onDownload && (
            <button
              onClick={onDownload}
              title="Download as PDF"
              className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all hover:opacity-80"
              style={{
                borderColor: 'rgba(99,102,241,0.4)',
                color: '#6366f1',
                backgroundColor: 'rgba(99,102,241,0.08)',
              }}
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>
          )}
        </div>
      </div>

      {paragraphs.map((para, i) => (
        <div key={i}>
          <p className="leading-relaxed text-[0.95rem]" style={{ color: 'var(--text-2)' }}>{para}</p>
          {charts.length > 0 && (i + 1) % step === 0 && charts[Math.floor((i + 1) / step) - 1] && (
            <ChartEmbed snapshot={charts[Math.floor((i + 1) / step) - 1]} />
          )}
        </div>
      ))}

      {charts.slice(Math.floor(paragraphs.length / step)).map(snap => <ChartEmbed key={snap.id} snapshot={snap} />)}

      {charts.length === 0 && (
        <p className="text-xs italic flex items-center gap-1.5 pt-1" style={{ color: 'var(--text-3)' }}>
          <Camera className="h-3.5 w-3.5" />
          Connect the backend + Ollama to embed live dashboard charts in the story
        </p>
      )}
    </div>
  )
}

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
      <div className="prose prose-sm max-w-none leading-relaxed" style={{ color: muted ? 'var(--text-3)' : 'var(--text-2)' }}>
        {story.split('\n\n').map((para, i) => <p key={i} className="mb-3 last:mb-0">{para.trim()}</p>)}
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
