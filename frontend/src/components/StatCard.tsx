interface StatCardProps {
  label: string
  value: string | number
  icon?: string
  color?: string
  sub?: string
}

const colorStyles: Record<string, { border: string; bg: string }> = {
  indigo:  { border: 'rgba(99,102,241,0.25)',  bg: 'rgba(99,102,241,0.08)'  },
  emerald: { border: 'rgba(16,185,129,0.25)',  bg: 'rgba(16,185,129,0.08)' },
  amber:   { border: 'rgba(245,158,11,0.25)',  bg: 'rgba(245,158,11,0.08)' },
  rose:    { border: 'rgba(244,63,94,0.25)',   bg: 'rgba(244,63,94,0.08)'  },
  violet:  { border: 'rgba(139,92,246,0.25)',  bg: 'rgba(139,92,246,0.08)' },
  sky:     { border: 'rgba(14,165,233,0.25)',  bg: 'rgba(14,165,233,0.08)' },
}

export function StatCard({ label, value, color = 'indigo', sub }: StatCardProps) {
  const c = colorStyles[color] || colorStyles.indigo

  return (
    <div
      className="rounded-xl border p-3 sm:p-4 flex flex-col gap-1 transition-all duration-200 hover:-translate-y-0.5"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: c.border,
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider leading-tight" style={{ color: 'var(--text-3)' }}>
        {label}
      </p>
      <p className="text-lg sm:text-xl lg:text-2xl font-extrabold leading-tight" style={{ color: 'var(--text-1)', wordBreak: 'break-word' }}>
        {value}
      </p>
      {sub && (
        <p className="text-[10px] sm:text-xs" style={{ color: 'var(--text-3)' }}>{sub}</p>
      )}
    </div>
  )
}
