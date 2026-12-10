import { useState, useEffect } from 'react'
import { UploadSection } from '@/components/UploadSection'
import { StatCard } from '@/components/StatCard'
import { Charts } from '@/components/Charts'
import { StoriesSection } from '@/components/StoriesSection'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { fetchSummary } from '@/lib/api'
import type { DataSummary } from '@/lib/api'
import { MOCK_SUMMARY } from '@/lib/mockData'
import { BarChart2, BookOpen, Upload, Loader, Sun, Moon, Wifi, WifiOff } from 'lucide-react'
import { useTheme } from '@/hooks/useTheme'
import { ChartProvider } from '@/lib/chartContext'

type Tab = 'upload' | 'dashboard' | 'stories'

export default function App() {
  const { theme, toggle } = useTheme()
  const [tab, setTab] = useState<Tab>('dashboard')          // open on dashboard by default
  const [datasetId, setDatasetId] = useState<string>('demo')
  const [summary, setSummary] = useState<DataSummary>(MOCK_SUMMARY)
  const [loadingSummary, setLoadingSummary] = useState(false)
  const [isDemo, setIsDemo] = useState(true)               // true = using mock data

  const isDark = theme === 'dark'

  // On mount check if backend is alive; if yes load live summary
  useEffect(() => {
    fetch('/api/health')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(() => setIsDemo(false))
      .catch(() => setIsDemo(true))
  }, [])

  async function handleUploadSuccess(id: string) {
    setDatasetId(id)
    setIsDemo(false)
    setLoadingSummary(true)
    try {
      const s = await fetchSummary(id)
      setSummary(s)
    } catch {
      // keep mock summary if backend fails after upload
    } finally {
      setLoadingSummary(false)
      setTab('dashboard')
    }
  }

  /* ─── shared nav button style helper ──────────────────────── */
  function navCls(id: Tab) {
    return tab === id
      ? { backgroundColor: 'var(--nav-active)', color: '#fff' }
      : { color: 'var(--text-2)', backgroundColor: 'transparent' }
  }

  return (
    <ChartProvider>
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg)', color: 'var(--text-1)' }}>

      {/* ── HEADER ── */}
      <header
        className="sticky top-0 z-50 border-b backdrop-blur-md"
        style={{ backgroundColor: 'var(--bg-header)', borderColor: 'var(--border)' }}
      >
        <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between gap-4">

          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 shadow-lg shadow-indigo-500/30">
              <span className="text-sm font-bold text-white">✦</span>
            </div>
            <div className="leading-none">
              <span className="font-bold tracking-tight" style={{ color: 'var(--text-1)' }}>StoryMind</span>
              <span className="ml-2 text-xs font-medium hidden sm:inline" style={{ color: 'var(--text-3)' }}>
                AI-Powered Data Storytelling
              </span>
            </div>
          </div>

          {/* Nav tabs — always enabled */}
          <nav className="flex items-center gap-1">
            {([
              { id: 'upload',    label: 'Upload',    icon: <Upload    className="h-3.5 w-3.5" /> },
              { id: 'dashboard', label: 'Dashboard', icon: <BarChart2 className="h-3.5 w-3.5" /> },
              { id: 'stories',   label: 'Stories',   icon: <BookOpen  className="h-3.5 w-3.5" /> },
            ] as { id: Tab; label: string; icon: React.ReactNode }[]).map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-150"
                style={navCls(t.id)}
                onMouseEnter={e => {
                  if (tab !== t.id) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--nav-hover)'
                }}
                onMouseLeave={e => {
                  if (tab !== t.id) (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
                }}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Demo / Live badge */}
            <div
              className="hidden md:flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border"
              style={isDemo
                ? { backgroundColor: 'rgba(245,158,11,0.1)', borderColor: 'rgba(245,158,11,0.3)', color: '#f59e0b' }
                : { backgroundColor: 'rgba(16,185,129,0.1)', borderColor: 'rgba(16,185,129,0.3)', color: '#10b981' }
              }
            >
              {isDemo
                ? <><WifiOff className="h-3 w-3" /> Demo Mode</>
                : <><Wifi    className="h-3 w-3" /> Live</>
              }
            </div>

            <span className="text-xs font-mono hidden lg:block" style={{ color: 'var(--text-3)' }}>
              llama3.1:8b · LangGraph
            </span>

            {/* Theme toggle */}
            <button
              onClick={toggle}
              aria-label="Toggle light/dark mode"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="relative flex h-9 w-16 items-center rounded-full p-1 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              style={{
                backgroundColor: isDark ? '#1e293b' : '#e2e8f0',
                border: '1px solid var(--border)',
              }}
            >
              <Moon className="absolute left-2 h-3.5 w-3.5 transition-opacity duration-200"
                style={{ color: isDark ? '#818cf8' : 'var(--text-3)', opacity: isDark ? 1 : 0.35 }} />
              <Sun  className="absolute right-2 h-3.5 w-3.5 transition-opacity duration-200"
                style={{ color: isDark ? 'var(--text-3)' : '#f59e0b', opacity: isDark ? 0.35 : 1 }} />
              <span
                className="relative z-10 flex h-6 w-6 items-center justify-center rounded-full shadow-md transition-all duration-300"
                style={{
                  backgroundColor: isDark ? '#6366f1' : '#ffffff',
                  transform: isDark ? 'translateX(0px)' : 'translateX(28px)',
                  boxShadow: isDark ? '0 0 8px rgba(99,102,241,0.5)' : '0 1px 4px rgba(0,0,0,0.15)',
                }}
              >
                {isDark ? <Moon className="h-3 w-3 text-white" /> : <Sun className="h-3 w-3 text-amber-500" />}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ── DEMO BANNER ── */}
      {isDemo && (
        <div
          className="border-b py-2.5 px-6 flex items-center justify-center gap-2 text-xs font-medium"
          style={{
            backgroundColor: 'rgba(245,158,11,0.10)',
            borderColor: 'rgba(245,158,11,0.25)',
          }}
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" style={{ color: '#b45309' }} />
          <span style={{ color: 'var(--text-1)' }}>
            <strong style={{ color: '#b45309' }}>Demo mode</strong>
            {' '}— showing sample data. Upload a CSV or start the FastAPI backend to use live data.
          </span>
        </div>
      )}

      {/* ── MAIN ── */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-6 py-8 space-y-8">

        {/* ── UPLOAD TAB ── */}
        {tab === 'upload' && (
          <div className="max-w-2xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
                AI-Powered Data Storytelling
              </h1>
              <p className="text-lg" style={{ color: 'var(--text-2)' }}>
                Upload your screen time CSV to generate insights and AI stories
              </p>
            </div>

            {/* Pipeline diagram */}
            <div
              className="rounded-xl border p-5"
              style={{ borderColor: 'var(--border)', backgroundColor: isDark ? 'rgba(99,102,241,0.04)' : 'rgba(99,102,241,0.05)' }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider mb-4 text-center" style={{ color: 'var(--text-2)' }}>
                Multi-Agent Pipeline
              </p>
              <div className="flex items-center justify-between gap-1 text-xs flex-wrap">
                {[
                  { label: 'Data\nAnalysis',  color: 'sky'    },
                  { label: 'Story\nDrafter',  color: 'indigo' },
                  { label: 'Emotional\nModerator', color: 'rose'   },
                  { label: 'Fact Checker\n& Quality', color: 'amber'  },
                  { label: 'Refiner',         color: 'violet' },
                ].map((agent, i) => (
                  <div key={i} className="flex items-center gap-1">
                    <div className={`rounded-lg border px-2 py-1.5 text-center leading-tight font-medium whitespace-pre-line
                      ${agent.color === 'sky'    ? 'border-sky-500/30    bg-sky-500/10    text-sky-500'    : ''}
                      ${agent.color === 'indigo' ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-500' : ''}
                      ${agent.color === 'rose'   ? 'border-rose-500/30   bg-rose-500/10   text-rose-500'   : ''}
                      ${agent.color === 'amber'  ? 'border-amber-500/30  bg-amber-500/10  text-amber-500'  : ''}
                      ${agent.color === 'violet' ? 'border-violet-500/30 bg-violet-500/10 text-violet-500' : ''}
                    `}>{agent.label}</div>
                    {i < 4 && <span style={{ color: 'var(--text-3)' }}>→</span>}
                  </div>
                ))}
              </div>
              <p className="text-center text-xs mt-3" style={{ color: 'var(--text-3)' }}>
                Refinement loop up to 3 iterations if quality score ≤ 8/10
              </p>
            </div>

            <Card>
              <CardHeader><CardTitle>Upload Screen Time Data</CardTitle></CardHeader>
              <CardContent>
                <UploadSection onUploadSuccess={handleUploadSuccess} />
              </CardContent>
            </Card>

            {/* Quick nav hint */}
            <p className="text-center text-sm" style={{ color: 'var(--text-3)' }}>
              Or{' '}
              <button
                className="underline font-medium"
                style={{ color: 'var(--accent)' }}
                onClick={() => setTab('dashboard')}
              >
                explore the dashboard
              </button>
              {' '}with demo data right now ↗
            </p>
          </div>
        )}

        {/* ── DASHBOARD TAB ── */}
        {tab === 'dashboard' && (
          <div className="space-y-8">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-2xl font-bold" style={{ color: 'var(--text-1)' }}>Dashboard</h2>
                <p className="text-sm mt-0.5" style={{ color: 'var(--text-2)' }}>
                  Dataset overview and interactive visualisations
                  {isDemo && <span className="ml-2 font-medium" style={{ color: '#d97706' }}>(sample data)</span>}
                </p>
              </div>
              {isDemo && (
                <button
                  onClick={() => setTab('upload')}
                  className="text-xs px-3 py-1.5 rounded-lg border font-medium transition-all"
                  style={{ borderColor: 'rgba(99,102,241,0.4)', color: 'var(--accent)', backgroundColor: 'rgba(99,102,241,0.08)' }}
                >
                  ↑ Upload your own CSV
                </button>
              )}
            </div>

            {loadingSummary ? (
              <div className="flex items-center justify-center gap-3 py-20" style={{ color: 'var(--text-2)' }}>
                <Loader className="h-5 w-5 animate-spin" />
                <span>Loading summary…</span>
              </div>
            ) : (
              <>
                {/* Stat cards */}
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                  <StatCard label="Total Records"       value={summary.total_rows}                          icon="📋" color="indigo" />
                  <StatCard label="Top Age Group"       value={summary.top_age_group}                       icon="👤" color="violet" sub="most respondents" />
                  <StatCard label="Top Device"          value={summary.top_device}                          icon="📱" color="rose"   sub="most used" />
                  <StatCard label="Top App Category"    value={summary.top_app_category}                    icon="📲" color="amber"  sub="most popular" />
                  <StatCard label="High Usage (>8h)"    value={`${summary.pct_high_usage}%`}                icon="⚠️" color="sky"    sub="respondents" />
                  <StatCard label="Entertainment Use"   value={`${summary.pct_entertainment}%`}             icon="🎮" color="emerald" sub="of screen time" />
                </div>

                {/* Charts */}
                <Charts summary={summary} />
              </>
            )}
          </div>
        )}

        {/* ── STORIES TAB ── */}
        {tab === 'stories' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-2xl font-bold" style={{ color: 'var(--text-1)' }}>Stories</h2>
                <p className="text-sm mt-0.5" style={{ color: 'var(--text-2)' }}>
                  Compare human-written, basic AI, and multi-agent AI narratives
                  {isDemo && <span className="ml-2 font-medium" style={{ color: '#d97706' }}>(demo stories)</span>}
                </p>
              </div>
            </div>
            <StoriesSection datasetId={datasetId} isDemo={isDemo} />
          </div>
        )}

      </main>

      {/* ── FOOTER ── */}
      <footer
        className="border-t py-4 text-center text-xs"
        style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}
      >
        AI-Powered Data Storytelling · React + FastAPI · LangGraph Multi-Agent Pipeline · llama3.1:8b
      </footer>
    </div>
    </ChartProvider>
  )
}
