import { useState, useEffect } from 'react'
import { UploadSection } from '@/components/UploadSection'
import { StatCard } from '@/components/StatCard'
import { Charts } from '@/components/Charts'
import { DynamicDashboard } from '@/components/DynamicCharts'
import { StoriesSection } from '@/components/StoriesSection'
import { fetchSummary, fetchDynamicSummary, BASE } from '@/lib/api'
import type { DataSummary, DynamicSummary } from '@/lib/api'
import { MOCK_SUMMARY } from '@/lib/mockData'
import { BarChart2, BookOpen, Upload, Loader, Sun, Moon, Wifi, WifiOff, Sparkles } from 'lucide-react'
import { useTheme } from '@/hooks/useTheme'
import { ChartProvider } from '@/lib/chartContext'

type Tab = 'upload' | 'dashboard' | 'stories'

export default function App() {
  const { theme, toggle } = useTheme()
  const [tab, setTab] = useState<Tab>('dashboard')          // open on dashboard by default
  const [datasetId, setDatasetId] = useState<string>('demo')
  const [summary, setSummary] = useState<DataSummary>(MOCK_SUMMARY)
  const [dynamicSummary, setDynamicSummary] = useState<DynamicSummary | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(false)
  const [isDemo, setIsDemo] = useState(true)               // true = using mock data

  const isDark = theme === 'dark'

  // On mount check if backend is alive; if yes load live summary
  useEffect(() => {
    fetch(`${BASE}/health`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(() => setIsDemo(false))
      .catch(() => setIsDemo(true))
  }, [])

  async function handleUploadSuccess(id: string) {
    setDatasetId(id)
    setIsDemo(false)
    setLoadingSummary(true)
    try {
      const [s, d] = await Promise.all([fetchSummary(id), fetchDynamicSummary(id)])
      setSummary(s)
      setDynamicSummary(d)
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
        <div className="mx-auto max-w-[1600px] px-8 h-16 flex items-center justify-between gap-4">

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
          <nav className="flex items-center gap-0.5 sm:gap-1">
            {([
              { id: 'upload',    label: 'Upload',    icon: <Upload    className="h-4 w-4" /> },
              { id: 'dashboard', label: 'Dashboard', icon: <BarChart2 className="h-4 w-4" /> },
              { id: 'stories',   label: 'Stories',   icon: <BookOpen  className="h-4 w-4" /> },
            ] as { id: Tab; label: string; icon: React.ReactNode }[]).map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="flex items-center gap-1 rounded-lg px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium transition-all duration-150 whitespace-nowrap"
                style={navCls(t.id)}
                onMouseEnter={e => {
                  if (tab !== t.id) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--nav-hover)'
                }}
                onMouseLeave={e => {
                  if (tab !== t.id) (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
                }}
              >
                {t.icon}
                <span className="hidden sm:inline">{t.label}</span>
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
              Gemini · LangGraph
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
      <main className="flex-1 mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10 space-y-6 sm:space-y-8 lg:space-y-10">

        {/* ── UPLOAD TAB ── */}
        {tab === 'upload' && (
          <div className="max-w-2xl mx-auto space-y-6">

            {/* Hero */}
            <div className="animate-slideUp text-center space-y-3 pt-4">
              <div className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold mb-1"
                style={{ borderColor: 'rgba(99,102,241,0.3)', backgroundColor: 'rgba(99,102,241,0.08)', color: '#6366f1' }}>
                <Sparkles className="h-3.5 w-3.5" />
                Screen Time &amp; Productivity Intelligence
              </div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400 bg-clip-text text-transparent leading-tight">
                Understand how you<br />spend your screen time
              </h1>
              <p className="text-base max-w-md mx-auto" style={{ color: 'var(--text-2)' }}>
                Upload your dataset and our AI turns raw numbers into clear, human stories about your digital habits and productivity.
              </p>
            </div>

            {/* Animated stat teasers */}
            <div className="animate-slideUp-delay1 grid grid-cols-3 gap-3">
              {[
                { sticker: '📱', label: 'Avg screen time', value: '6–8 hrs/day',       color: '#6366f1', bg: 'rgba(99,102,241,0.08)'  },
                { sticker: '⚡', label: 'Productivity drop', value: 'after 4+ hrs',    color: '#f59e0b', bg: 'rgba(245,158,11,0.08)'  },
                { sticker: '🎮', label: 'Top activity',     value: 'Entertainment',    color: '#10b981', bg: 'rgba(16,185,129,0.08)'  },
              ].map((s, i) => (
                <div key={s.label}
                  className="rounded-2xl border p-4 text-center space-y-2 transition-transform duration-200 hover:-translate-y-1 cursor-default"
                  style={{ backgroundColor: s.bg, borderColor: 'var(--border)' }}>
                  <div className={`text-3xl animate-float${i === 1 ? '2' : i === 2 ? '3' : ''}`}>{s.sticker}</div>
                  <div className="text-sm font-bold" style={{ color: s.color }}>{s.value}</div>
                  <div className="text-xs" style={{ color: 'var(--text-3)' }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Upload card */}
            <div className="animate-slideUp-delay2 rounded-2xl border p-6"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2 mb-5">
                <span className="text-xl animate-float">📂</span>
                <div>
                  <h2 className="font-bold text-sm" style={{ color: 'var(--text-1)' }}>Upload your screen time CSV</h2>
                  <p className="text-xs" style={{ color: 'var(--text-3)' }}>Survey · Numeric · LLM instruction formats all supported</p>
                </div>
              </div>
              <UploadSection onUploadSuccess={handleUploadSuccess} />
            </div>

            {/* What we analyse */}
            <div className="animate-slideUp-delay3 rounded-2xl border p-5 space-y-4"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-card)' }}>
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                🔬 What we detect from your data
              </p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { sticker: '📊', label: 'Usage Patterns',       desc: 'Daily & hourly screen time distribution',          delay: 0    },
                  { sticker: '🧠', label: 'Productivity Score',    desc: 'How screen time affects focus and output',          delay: 0.05 },
                  { sticker: '👥', label: 'Demographics',          desc: 'Age, occupation, and device breakdowns',            delay: 0.1  },
                  { sticker: '📲', label: 'App Categories',        desc: 'Social, gaming, productivity, streaming',          delay: 0.15 },
                  { sticker: '😴', label: 'Sleep Impact',          desc: 'Correlation between screen time and sleep',        delay: 0.2  },
                  { sticker: '⚠️', label: 'High-Risk Groups',      desc: 'Users exceeding healthy usage thresholds',         delay: 0.25 },
                ].map(item => (
                  <div key={item.label}
                    className="flex items-start gap-2.5 p-3 rounded-xl border transition-all duration-200 hover:scale-[1.02] cursor-default"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'rgba(99,102,241,0.04)' }}>
                    <span className="text-xl shrink-0 mt-0.5">{item.sticker}</span>
                    <div>
                      <p className="text-xs font-semibold" style={{ color: 'var(--text-1)' }}>{item.label}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Pipeline */}
            <div className="animate-slideUp-delay4 rounded-2xl border p-5"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-card)' }}>
              <p className="text-xs font-bold uppercase tracking-wider mb-4" style={{ color: 'var(--text-3)' }}>
                🤖 How the AI pipeline works
              </p>
              <div className="space-y-3">
                {[
                  { n:'1', sticker:'🔍', label:'Data Analysis Agent',      desc:'Reads usage hours, top apps, device types, productivity scores', color:'#6366f1' },
                  { n:'2', sticker:'✍️', label:'Story Drafter Agent',       desc:'Writes a 4-paragraph narrative from findings',                  color:'#8b5cf6' },
                  { n:'3', sticker:'💚', label:'Emotional Moderator Agent', desc:'Reframes findings as growth — no blame, just understanding',    color:'#ec4899' },
                  { n:'4', sticker:'✅', label:'Fact Checker Agent',        desc:'Verifies every claim, scores quality 0–10',                    color:'#f59e0b' },
                  { n:'5', sticker:'🔄', label:'Refinement Agent',          desc:'Auto-rewrites up to 3× until quality exceeds 8/10',            color:'#10b981' },
                ].map(item => (
                  <div key={item.n} className="flex items-start gap-3 group">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white mt-0.5 transition-transform group-hover:scale-110"
                      style={{ backgroundColor: item.color }}>
                      {item.n}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-1)' }}>
                        <span>{item.sticker}</span>{item.label}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Supported formats */}
            <div className="rounded-xl border p-4 space-y-3"
              style={{ borderColor: 'rgba(99,102,241,0.2)', backgroundColor: 'rgba(99,102,241,0.04)' }}>
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-3)' }}>
                📁 Supported CSV formats
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { sticker: '📋', label: 'Survey / Categorical',   desc: 'Age Group, Device, App Category…' },
                  { sticker: '📈', label: 'Numeric / Productivity', desc: 'screen_time_hours, sleep_hours…'  },
                  { sticker: '🤖', label: 'LLM Instruction',        desc: 'instruction + response columns'   },
                ].map(f => (
                  <div key={f.label}
                    className="flex-1 min-w-[140px] flex items-start gap-2 rounded-xl border px-3 py-2.5 transition-all hover:scale-[1.02] cursor-default"
                    style={{ borderColor: 'rgba(99,102,241,0.25)', backgroundColor: 'rgba(99,102,241,0.08)' }}>
                    <span className="text-lg shrink-0">{f.sticker}</span>
                    <div>
                      <p className="text-xs font-semibold" style={{ color: '#818cf8' }}>{f.label}</p>
                      <p className="text-xs" style={{ color: 'var(--text-3)' }}>{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom hint */}
            <p className="text-center text-sm pb-4 animate-slideUp" style={{ color: 'var(--text-3)' }}>
              Just want to explore?{' '}
              <button className="underline font-semibold" style={{ color: 'var(--accent)' }}
                onClick={() => setTab('dashboard')}>
                View the demo dashboard →
              </button>
            </p>
          </div>
        )}

        {/* ── DASHBOARD TAB ── */}
        {tab === 'dashboard' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold" style={{ color: 'var(--text-1)' }}>Dashboard</h2>
                <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-2)' }}>
                  Dataset overview and interactive visualisations
                  {isDemo && <span className="ml-2 font-medium" style={{ color: '#d97706' }}>(sample data)</span>}
                </p>
              </div>
              {isDemo && (
                <button
                  onClick={() => setTab('upload')}
                  className="text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-all"
                  style={{ borderColor: 'rgba(99,102,241,0.4)', color: 'var(--accent)', backgroundColor: 'rgba(99,102,241,0.08)' }}
                >
                  ↑ Upload CSV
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
                {/* Stat cards — show dynamic ones for real uploads, mock for demo */}
                {!isDemo && dynamicSummary ? (
                  <DynamicDashboard summary={dynamicSummary} />
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-3 lg:gap-4">
                      <StatCard label="Total Records"      value={summary.total_rows}              color="indigo" />
                      <StatCard label="Top Age Group"      value={summary.top_age_group}           color="violet" sub="most respondents" />
                      <StatCard label="Top Device"         value={summary.top_device}              color="rose"   sub="most used" />
                      <StatCard label="Top App Category"   value={summary.top_app_category}        color="amber"  sub="most popular" />
                      <StatCard label="High Usage (>8h)"   value={`${summary.pct_high_usage}%`}    color="sky"    sub="respondents" />
                      <StatCard label="Entertainment"      value={`${summary.pct_entertainment}%`} color="emerald" sub="of screen time" />
                    </div>
                    <Charts summary={summary} />
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* ── STORIES TAB ── */}
        {tab === 'stories' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold" style={{ color: 'var(--text-1)' }}>Stories</h2>
                <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-2)' }}>
                  Compare human-written and AI narratives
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
        AI-Powered Data Storytelling · React + FastAPI · LangGraph Multi-Agent Pipeline · Gemini
      </footer>
    </div>
    </ChartProvider>
  )
}
