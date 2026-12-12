/**
 * DynamicCharts — renders charts for ANY uploaded CSV automatically.
 * Bar charts for numeric/high-cardinality columns, pie charts for low-cardinality.
 */
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
} from 'recharts'
import type { DynamicSummary, DynamicStatCard } from '@/lib/api'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { useTheme } from '@/hooks/useTheme'
import { useWindowSize } from '@/hooks/useWindowSize'

const PALETTE = ['#6366f1','#10b981','#f59e0b','#ec4899','#0ea5e9','#8b5cf6','#14b8a6','#f43f5e']

const COLOR_MAP: Record<number, { border: string; bg: string }> = {
  0: { border: 'rgba(99,102,241,0.25)',  bg: 'rgba(99,102,241,0.08)'  },
  1: { border: 'rgba(16,185,129,0.25)',  bg: 'rgba(16,185,129,0.08)' },
  2: { border: 'rgba(245,158,11,0.25)',  bg: 'rgba(245,158,11,0.08)' },
  3: { border: 'rgba(244,63,94,0.25)',   bg: 'rgba(244,63,94,0.08)'  },
  4: { border: 'rgba(14,165,233,0.25)',  bg: 'rgba(14,165,233,0.08)' },
  5: { border: 'rgba(139,92,246,0.25)',  bg: 'rgba(139,92,246,0.08)' },
  6: { border: 'rgba(16,185,129,0.25)',  bg: 'rgba(16,185,129,0.08)' },
}

interface Props {
  summary: DynamicSummary
}

export function DynamicDashboard({ summary }: Props) {
  const { theme } = useTheme()
  const { isMobile } = useWindowSize()
  const isDark = theme === 'dark'

  const grid   = isDark ? '#1e293b' : '#e2e8f0'
  const tick   = isDark ? '#94a3b8' : '#64748b'
  const tip    = { background: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: isMobile ? 12 : 13 }
  const tipI   = { color: '#f1f5f9' }
  const tipL   = { color: '#94a3b8', marginBottom: 2, fontWeight: 500 as const }
  const cursor = { fill: isDark ? 'rgba(99,102,241,0.06)' : 'rgba(99,102,241,0.09)' }
  const h      = isMobile ? 200 : 260

  return (
    <div className="space-y-5">

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2 sm:gap-3">
        {summary.stat_cards.map((card: DynamicStatCard, i: number) => {
          const c = COLOR_MAP[i % 7]
          return (
            <div key={card.label}
              className="rounded-xl border p-3 sm:p-4 flex flex-col gap-1 transition-all hover:-translate-y-0.5"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: c.border, boxShadow: 'var(--shadow-card)' }}>
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider leading-tight" style={{ color: 'var(--text-3)' }}>
                {card.label}
              </p>
              <p className="text-lg sm:text-xl font-extrabold leading-tight" style={{ color: 'var(--text-1)', wordBreak: 'break-word' }}>
                {card.value}
              </p>
              {card.sub && <p className="text-[10px] sm:text-xs" style={{ color: 'var(--text-3)' }}>{card.sub}</p>}
            </div>
          )
        })}
      </div>

      {/* ── Charts grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {summary.charts.map((chart, ci) => {
          const xKey = chart.x_key as string
          const yKey = chart.y_key as string

          return (
            <Card key={chart.id} className={summary.charts.length === 1 || ci === 0 && summary.charts.length % 2 !== 0 ? 'md:col-span-2' : ''}>
              <CardHeader><CardTitle>{chart.title}</CardTitle></CardHeader>
              <CardContent>
                {chart.type === 'pie' ? (
                  <ResponsiveContainer width="100%" height={h}>
                    <PieChart>
                      <Pie
                        data={chart.data}
                        dataKey={yKey}
                        nameKey={xKey}
                        cx="50%" cy="50%"
                        innerRadius={isMobile ? 40 : 60}
                        outerRadius={isMobile ? 75 : 100}
                        paddingAngle={3}
                        label={({ name, percent }) => isMobile
                          ? `${((percent ?? 0) * 100).toFixed(0)}%`
                          : `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                        labelLine={!isMobile}
                      >
                        {chart.data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={tip} itemStyle={tipI} labelStyle={tipL}
                        formatter={(v: unknown) => [String(v), 'Count'] as [string, string]} />
                      {isMobile && <Legend iconSize={10} />}
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <ResponsiveContainer width="100%" height={h}>
                    <BarChart data={chart.data} barSize={isMobile ? 20 : 36}>
                      <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                      <XAxis
                        dataKey={xKey}
                        tick={{ fill: tick, fontSize: isMobile ? 9 : 11 }}
                        stroke={grid}
                        interval={0}
                        angle={chart.data.length > 6 ? -30 : 0}
                        textAnchor={chart.data.length > 6 ? 'end' : 'middle'}
                        height={chart.data.length > 6 ? 50 : 30}
                      />
                      <YAxis tick={{ fill: tick, fontSize: isMobile ? 9 : 11 }} stroke={grid} />
                      <Tooltip contentStyle={tip} itemStyle={tipI} labelStyle={tipL} cursor={cursor}
                        formatter={(v: unknown) => [String(v), 'Count'] as [string, string]} />
                      <Bar dataKey={yKey} radius={[4, 4, 0, 0]}>
                        {chart.data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          )
        })}

        {summary.charts.length === 0 && (
          <div className="md:col-span-2 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-16 text-center"
            style={{ borderColor: 'var(--border)' }}>
            <p className="text-4xl">📊</p>
            <p className="text-sm" style={{ color: 'var(--text-2)' }}>
              No chart-able columns found in this dataset.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
