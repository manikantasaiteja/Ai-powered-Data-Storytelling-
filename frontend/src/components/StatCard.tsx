interface StatCardProps {
  label: string
  value: string | number
  icon: string
  color?: string
  sub?: string
}

const colorStyles: Record<string, { border: string; bg: string; text: string }> = {
  indigo:  { border: 'rgba(99,102,241,0.25)',  bg: 'rgba(99,102,241,0.08)',  text: '#6366f1' },
  emerald: { border: 'rgba(16,185,129,0.25)',  bg: 'rgba(16,185,129,0.08)', text: '#10b981' },
  amber:   { border: 'rgba(245,158,11,0.25)',  bg: 'rgba(245,158,11,0.08)', text: '#f59e0b' },
  rose:    { border: 'rgba(244,63,94,0.25)',   bg: 'rgba(244,63,94,0.08)',  text: '#f43f5e' },
  violet:  { border: 'rgba(139,92,246,0.25)',  bg: 'rgba(139,92,246,0.08)', text: '#8b5cf6' },
  sky:     { border: 'rgba(14,165,233,0.25)',  bg: 'rgba(14,165,233,0.08)', text: '#0ea5e9' },
}

export function StatCard({ label, value, icon, color = 'indigo', sub }: StatCardProps) {
  const c = colorStyles[color] || colorStyles.indigo

  return (
    <div
      className="rounded-xl border p-4 sm:p-5 lg:p-6 flex items-start gap-3 sm:gap-4 lg:gap-5 transition-all duration-200 hover:-translate-y-1"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: c.border,
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Icon */}
      <div
        className="flex h-10 w-10 sm:h-12 sm:w-12 lg:h-14 lg:w-14 shrink-0 items-center justify-center rounded-xl text-xl sm:text-2xl lg:text-3xl"
        style={{ backgroundColor: c.bg }}
      >
        {icon}
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-3)' }}>
          {label}
        </p>
        <p className="text-xl sm:text-2xl lg:text-3xl font-extrabold truncate leading-tight" style={{ color: 'var(--text-1)' }}>
          {value}
        </p>
        {sub && (
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{sub}</p>
        )}
      </div>
    </div>
  )
}
