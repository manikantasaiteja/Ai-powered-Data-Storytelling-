import { cn } from '@/lib/utils'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info'
}

const variants = {
  default: 'border border-[var(--border)] text-[var(--text-2)] bg-[var(--bg-card)]',
  success: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30',
  warning: 'bg-amber-500/15  text-amber-600  dark:text-amber-400  border border-amber-500/30',
  danger:  'bg-red-500/15    text-red-600    dark:text-red-400    border border-red-500/30',
  info:    'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30',
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        variants[variant],
        className
      )}
      {...props}
    />
  )
}
