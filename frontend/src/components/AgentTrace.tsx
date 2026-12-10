import { CheckCircle, Clock, Loader, Brain, Pen, Heart, ShieldCheck, Wand2 } from 'lucide-react'
import type { AgentStep } from '@/lib/api'
import { Badge } from '@/components/ui/badge'

const AGENT_META: Record<string, { icon: React.ReactNode; color: string; description: string }> = {
  'Data Analysis Agent':              { icon: <Brain      className="h-4 w-4" />, color: 'sky',    description: 'Processes CSV data and extracts statistical insights' },
  'Story Drafter Agent':              { icon: <Pen        className="h-4 w-4" />, color: 'indigo', description: 'Crafts the initial narrative from insights' },
  'Emotional Moderator':              { icon: <Heart      className="h-4 w-4" />, color: 'rose',   description: 'Ensures empathetic and balanced tone' },
  'Fact Checker & Quality Evaluator': { icon: <ShieldCheck className="h-4 w-4" />, color: 'amber', description: 'Validates accuracy and scores quality (0–10)' },
  'Refiner Agent':                    { icon: <Wand2      className="h-4 w-4" />, color: 'violet', description: 'Polishes story if quality score ≤ 8' },
}

// Theme-safe inline styles per agent colour
const agentStyles: Record<string, { card: React.CSSProperties; icon: React.CSSProperties }> = {
  sky:    { card: { borderColor: 'rgba(14,165,233,0.3)',   backgroundColor: 'rgba(14,165,233,0.07)'  }, icon: { color: '#0ea5e9', backgroundColor: 'rgba(14,165,233,0.12)'  } },
  indigo: { card: { borderColor: 'rgba(99,102,241,0.3)',  backgroundColor: 'rgba(99,102,241,0.07)'  }, icon: { color: '#6366f1', backgroundColor: 'rgba(99,102,241,0.12)'  } },
  rose:   { card: { borderColor: 'rgba(244,63,94,0.3)',   backgroundColor: 'rgba(244,63,94,0.07)'   }, icon: { color: '#f43f5e', backgroundColor: 'rgba(244,63,94,0.12)'   } },
  amber:  { card: { borderColor: 'rgba(245,158,11,0.3)',  backgroundColor: 'rgba(245,158,11,0.07)'  }, icon: { color: '#f59e0b', backgroundColor: 'rgba(245,158,11,0.12)'  } },
  violet: { card: { borderColor: 'rgba(139,92,246,0.3)',  backgroundColor: 'rgba(139,92,246,0.07)'  }, icon: { color: '#8b5cf6', backgroundColor: 'rgba(139,92,246,0.12)'  } },
}

interface AgentTraceProps {
  steps: AgentStep[]
  iterations: number
  qualityScore: number
}

export function AgentTrace({ steps, iterations, qualityScore }: AgentTraceProps) {
  return (
    <div className="space-y-3">

      {/* ── Summary bar ── */}
      <div
        className="flex flex-wrap gap-4 rounded-lg border p-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <Kv label="Iterations"         value={`${iterations}/3`} />
        <div className="flex items-center gap-2 text-sm">
          <span style={{ color: 'var(--text-2)' }}>Final Quality Score:</span>
          <Badge variant={qualityScore >= 8 ? 'success' : qualityScore >= 6 ? 'warning' : 'danger'}>
            {qualityScore}/10
          </Badge>
        </div>
        <Kv label="Agents run" value={String(steps.length)} className="ml-auto" />
      </div>

      {/* ── Agent steps ── */}
      {steps.map((step, i) => {
        const meta   = AGENT_META[step.agent] || { icon: <Brain className="h-4 w-4" />, color: 'indigo', description: '' }
        const styles = agentStyles[meta.color] || agentStyles.indigo

        return (
          <div key={i} className="rounded-xl border p-4" style={styles.card}>
            <div className="flex items-start gap-3">

              {/* Icon */}
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                style={styles.icon}
              >
                {meta.icon}
              </div>

              <div className="flex-1 min-w-0">
                {/* Header row */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm" style={{ color: 'var(--text-1)' }}>
                    {step.agent}
                  </span>
                  <StatusIcon status={step.status} />
                  <span className="text-xs ml-auto" style={{ color: 'var(--text-3)' }}>
                    {step.duration_ms} ms
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
                  {meta.description}
                </p>

                {/* Output preview */}
                {step.output_preview && (
                  <p
                    className="text-sm mt-2 leading-relaxed italic pl-3"
                    style={{
                      color: 'var(--text-2)',
                      borderLeft: '2px solid var(--border)',
                    }}
                  >
                    {step.output_preview}
                  </p>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ── Helpers ── */
function Kv({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex items-center gap-2 text-sm ${className}`}>
      <span style={{ color: 'var(--text-2)' }}>{label}:</span>
      <span className="font-semibold" style={{ color: 'var(--text-1)' }}>{value}</span>
    </div>
  )
}

function StatusIcon({ status }: { status: AgentStep['status'] }) {
  if (status === 'completed') return <CheckCircle className="h-4 w-4 text-emerald-500" />
  if (status === 'running')   return <Loader      className="h-4 w-4 text-indigo-500 animate-spin" />
  return                             <Clock       className="h-4 w-4" style={{ color: 'var(--text-3)' }} />
}
