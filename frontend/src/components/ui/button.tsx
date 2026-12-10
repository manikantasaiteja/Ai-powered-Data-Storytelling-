import { cn } from '@/lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

const sizes = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2   text-sm gap-2',
  lg: 'px-6 py-3   text-base gap-2',
}

export function Button({
  className, variant = 'primary', size = 'md',
  loading, disabled, children, style, ...props
}: ButtonProps) {

  // Use inline style for theme-sensitive variants so they work in both modes
  const variantStyle: React.CSSProperties =
    variant === 'secondary'
      ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-1)', border: '1px solid var(--border)' }
      : variant === 'ghost'
      ? { backgroundColor: 'transparent', color: 'var(--text-2)' }
      : {}   // primary & danger use Tailwind classes (always visible)

  const variantClass =
    variant === 'primary'   ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20' :
    variant === 'danger'    ? 'bg-red-600 hover:bg-red-500 text-white' :
    'hover:opacity-80'

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-all duration-150',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variantClass, sizes[size], className
      )}
      style={{ ...variantStyle, ...style }}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      )}
      {children}
    </button>
  )
}
