import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
  RadialBarChart, RadialBar,
} from 'recharts'
import { useEffect } from 'react'
import type { DataSummary } from '@/lib/api'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { useTheme } from '@/hooks/useTheme'
import { useChartCapture } from '@/hooks/useChartCapture'
import { useChartContext } from '@/lib/chartContext'
import { useWindowSize } from '@/hooks/useWindowSize'

const PALETTE    = ['#6366f1','#10b981','#f59e0b','#ec4899','#0ea5e9','#8b5cf6','#14b8a6']
const PIE_COLORS = ['#6366f1','#10b981','#f59e0b','#ec4899','#0ea5e9']
const fmt = (v: unknown): [string, string] => [String(v), 'Respondents']

interface Props { summary: DataSummary }

export function Charts({ summary }: Props) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const { isMobile, isTablet } = useWindowSize()
  const { register, captureAll } = useChartCapture()
  const { setCapturing, setCaptureAll, setCaptureAndGet } = useChartContext()

  useEffect(() => {
    setCaptureAndGet(async () => {
      setCapturing(true)
      const snaps = await captureAll()
      setCapturing(false)
      return snaps
    })
    setCaptureAll(async () => {
      setCapturing(true)
      await captureAll()
      setCapturing(false)
    })
  }, [captureAll, setCaptureAll, setCaptureAndGet, setCapturing])

  const grid   = isDark ? '#1e293b' : '#e2e8f0'
  const tick   = isDark ? '#94a3b8' : '#64748b'
  const cursor = { fill: isDark ? 'rgba(99,102,241,0.06)' : 'rgba(99,102,241,0.09)' }
  const tip    = { background: '#0f172a', border: '1px solid #334155', borderRadius: 10, fontSize: isMobile ? 12 : 14 }
  const tipI   = { color: '#f1f5f9' }
  const tipL   = { color: '#94a3b8', marginBottom: 2, fontWeight: 500 as const }
  const tickSize = isMobile ? 10 : isTablet ? 11 : 13
  const barSize  = isMobile ? 24 : isTablet ? 32 : 42

  // Responsive chart heights
  const hLarge  = isMobile ? 220 : isTablet ? 260 : 320
  const hMedium = isMobile ? 200 : isTablet ? 240 : 300
  const hSmall  = isMobile ? 180 : isTablet ? 220 : 280

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">

      {/* 1 ── Screen Time Distribution */}
      <Card className="xl:col-span-2">
        <div ref={register('screen-time-dist', 'Screen Time Distribution')}>
          <CardHeader><CardTitle>Screen Time Distribution (Daily)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={hLarge}>
              <BarChart data={summary.screen_time_distribution} barSize={isMobile ? 28 : 56}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="range" tick={{ fill: tick, fontSize: tickSize }} stroke={grid} />
                <YAxis tick={{ fill: tick, fontSize: tickSize }} stroke={grid}
                  label={isMobile ? undefined : { value: 'Respondents', angle: -90, position: 'insideLeft', fill: tick, fontSize: 13 }} />
                <Tooltip contentStyle={tip} itemStyle={tipI} labelStyle={tipL} cursor={cursor}
                  formatter={(v: unknown, _n: unknown, p: { payload?: { pct?: number } }) =>
                    [`${String(v)} (${p?.payload?.pct ?? 0}%)`, 'Count'] as [string, string]} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {summary.screen_time_distribution.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </div>
      </Card>

      {/* 2 ── Age Group */}
      <Card>
        <div ref={register('age-group', 'Respondents by Age Group')}>
          <CardHeader><CardTitle>Respondents by Age Group</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={hMedium}>
              <BarChart data={summary.age_group_dist} barSize={barSize} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={grid} horizontal={false} />
                <XAxis type="number" tick={{ fill: tick, fontSize: tickSize }} stroke={grid} />
                <YAxis dataKey="name" type="category" width={isMobile ? 68 : 90} tick={{ fill: tick, fontSize: tickSize }} stroke={grid} />
                <Tooltip contentStyle={tip} itemStyle={tipI} labelStyle={tipL} cursor={cursor} formatter={fmt} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {summary.age_group_dist.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </div>
      </Card>

      {/* 3 ── Device Usage */}
      <Card>
        <div ref={register('device-usage', 'Device Usage Breakdown')}>
          <CardHeader><CardTitle>Device Usage Breakdown</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={hMedium}>
              <PieChart>
                <Pie data={summary.device_dist} dataKey="count" nameKey="name"
                  cx="50%" cy="50%"
                  innerRadius={isMobile ? 45 : 72}
                  outerRadius={isMobile ? 80 : 112}
                  paddingAngle={3}
                  label={({ name, percent }) => isMobile ? `${((percent ?? 0) * 100).toFixed(0)}%` : `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  labelLine={false}>
                  {summary.device_dist.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tip} itemStyle={tipI} labelStyle={tipL} formatter={fmt} />
                {isMobile && <Legend iconSize={10} />}
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </div>
      </Card>

      {/* 4 ── App Categories */}
      <Card>
        <div ref={register('app-categories', 'Top App Categories')}>
          <CardHeader><CardTitle>Top App Categories</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={hMedium}>
              <BarChart data={summary.app_category_dist} barSize={barSize}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: tick, fontSize: isMobile ? 9 : 12 }} stroke={grid} />
                <YAxis tick={{ fill: tick, fontSize: tickSize }} stroke={grid} />
                <Tooltip contentStyle={tip} itemStyle={tipI} labelStyle={tipL} cursor={cursor} formatter={fmt} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {summary.app_category_dist.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </div>
      </Card>

      {/* 5 ── Screen Time Period */}
      <Card>
        <div ref={register('screen-period', 'Peak Screen Time Period')}>
          <CardHeader><CardTitle>Peak Screen Time Period</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={hMedium}>
              <BarChart data={summary.period_dist} barSize={barSize}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: tick, fontSize: isMobile ? 8 : 11 }} stroke={grid} />
                <YAxis tick={{ fill: tick, fontSize: tickSize }} stroke={grid} />
                <Tooltip contentStyle={tip} itemStyle={tipI} labelStyle={tipL} cursor={cursor} formatter={fmt} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {summary.period_dist.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </div>
      </Card>

      {/* 6 ── Activity Split */}
      <Card className="xl:col-span-2">
        <div ref={register('activity-split', 'Entertainment vs Academic / Work')}>
          <CardHeader><CardTitle>Screen Activity: Entertainment vs Academic / Work</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-12">
              <ResponsiveContainer width={isMobile ? '100%' : 260} height={isMobile ? 200 : 260}>
                <PieChart>
                  <Pie data={summary.activity_dist} dataKey="count" nameKey="name"
                    cx="50%" cy="50%"
                    innerRadius={isMobile ? 50 : 72}
                    outerRadius={isMobile ? 80 : 110}
                    paddingAngle={4}>
                    {summary.activity_dist.map((_, i) => <Cell key={i} fill={i === 0 ? '#6366f1' : '#10b981'} />)}
                  </Pie>
                  <Tooltip contentStyle={tip} itemStyle={tipI} labelStyle={tipL} formatter={fmt} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-4 sm:gap-6 flex-1 w-full">
                {summary.activity_dist.map((d, i) => {
                  const pct   = Math.round((d.count / summary.total_rows) * 100)
                  const color = i === 0 ? '#6366f1' : '#10b981'
                  return (
                    <div key={d.name}>
                      <div className="flex justify-between mb-2 text-sm sm:text-base font-semibold" style={{ color: 'var(--text-1)' }}>
                        <span>{d.name}</span>
                        <span style={{ color }}>{pct}%</span>
                      </div>
                      <div className="h-3 sm:h-4 rounded-full overflow-hidden" style={{ backgroundColor: isDark ? '#1e293b' : '#e2e8f0' }}>
                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
                      </div>
                    </div>
                  )
                })}
                <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-3)' }}>Based on {summary.total_rows} respondents</p>
              </div>
            </div>
          </CardContent>
        </div>
      </Card>

      {/* 7 ── Occupation */}
      <Card>
        <div ref={register('occupation', 'Occupation Split')}>
          <CardHeader><CardTitle>Occupation Split</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={hSmall}>
              <RadialBarChart innerRadius="30%" outerRadius="90%" startAngle={180} endAngle={0}
                data={summary.occupation_dist.map((d, i) => ({ ...d, fill: PALETTE[i] }))}>
                <RadialBar dataKey="count"
                  label={{ position: 'insideStart', fill: isDark ? '#fff' : '#1e293b', fontSize: tickSize, fontWeight: 600 }} />
                <Legend iconSize={10}
                  formatter={(v) => <span style={{ color: 'var(--text-1)', fontSize: isMobile ? 12 : 14, fontWeight: 500 }}>{v}</span>} />
                <Tooltip contentStyle={tip} itemStyle={tipI} labelStyle={tipL} formatter={fmt} />
              </RadialBarChart>
            </ResponsiveContainer>
          </CardContent>
        </div>
      </Card>

      {/* 8 ── Education */}
      <Card>
        <div ref={register('education', 'Education Level')}>
          <CardHeader><CardTitle>Education Level</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={hSmall}>
              <BarChart data={summary.education_dist} barSize={isMobile ? 36 : 52}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: tick, fontSize: isMobile ? 9 : 12 }} stroke={grid} />
                <YAxis tick={{ fill: tick, fontSize: tickSize }} stroke={grid} />
                <Tooltip contentStyle={tip} itemStyle={tipI} labelStyle={tipL} cursor={cursor} formatter={fmt} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {summary.education_dist.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </div>
      </Card>

    </div>
  )
}
