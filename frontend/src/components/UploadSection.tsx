import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, Sparkles } from 'lucide-react'
import { uploadCSV } from '@/lib/api'

interface UploadSectionProps {
  onUploadSuccess: (datasetId: string) => void
}

export function UploadSection({ onUploadSuccess }: UploadSectionProps) {
  const [status, setStatus]         = useState<'idle' | 'uploading' | 'success' | 'error'>('idle')
  const [message, setMessage]       = useState('')
  const [filename, setFilename]     = useState('')
  const [fileSize, setFileSize]     = useState('')
  const [progress, setProgress]     = useState(0)
  const [rowCount, setRowCount]     = useState<number | null>(null)
  const [colCount, setColCount]     = useState<number | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return
    setFilename(file.name)
    setFileSize(formatBytes(file.size))
    setStatus('uploading')
    setMessage('')
    setProgress(0)

    const interval = setInterval(() => {
      setProgress(p => (p < 85 ? p + Math.random() * 14 : p))
    }, 180)

    try {
      const res = await uploadCSV(file)
      clearInterval(interval)
      setProgress(100)
      setRowCount(res.rows ?? null)
      setColCount(res.columns?.length ?? null)
      setTimeout(() => {
        setStatus('success')
        setShowConfetti(true)
        setMessage(res.message)
        onUploadSuccess(res.dataset_id)
        setTimeout(() => setShowConfetti(false), 1200)
      }, 400)
    } catch (err: unknown) {
      clearInterval(interval)
      setProgress(0)
      setStatus('error')
      setMessage(err instanceof Error ? err.message : 'Upload failed. Make sure the backend is running.')
    }
  }, [onUploadSuccess])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false,
    disabled: status === 'uploading',
  })

  function reset() {
    setStatus('idle'); setMessage(''); setFilename(''); setFileSize('')
    setProgress(0); setRowCount(null); setColCount(null)
  }

  return (
    <div className="space-y-4">

      {/* ── IDLE DROP ZONE ── */}
      {status === 'idle' && (
        <div
          {...getRootProps()}
          className="relative flex flex-col items-center justify-center gap-5 rounded-2xl border-2 border-dashed p-10 cursor-pointer overflow-hidden transition-all duration-300"
          style={{
            borderColor: isDragActive ? '#6366f1' : 'var(--border)',
            backgroundColor: isDragActive ? 'rgba(99,102,241,0.09)' : 'var(--bg-card)',
            transform: isDragActive ? 'scale(1.015)' : 'scale(1)',
            boxShadow: isDragActive ? '0 0 40px rgba(99,102,241,0.15)' : 'none',
          }}
        >
          <input {...getInputProps()} />

          {/* Floating sticker decorations */}
          {!isDragActive && (
            <>
              <span className="animate-float  pointer-events-none select-none absolute top-4  left-6  text-2xl opacity-60">📱</span>
              <span className="animate-float2 pointer-events-none select-none absolute top-6  right-8 text-xl  opacity-50">⚡</span>
              <span className="animate-float3 pointer-events-none select-none absolute bottom-5 left-10 text-xl opacity-50">🧠</span>
              <span className="animate-float  pointer-events-none select-none absolute bottom-4 right-6 text-2xl opacity-60" style={{ animationDelay: '1s' }}>📊</span>
              <span className="animate-float2 pointer-events-none select-none absolute top-1/2 left-4 text-lg  opacity-40" style={{ animationDelay: '0.5s' }}>😴</span>
              <span className="animate-float3 pointer-events-none select-none absolute top-1/2 right-5 text-lg opacity-40" style={{ animationDelay: '1.5s' }}>🎯</span>
            </>
          )}

          {/* Orbit animation around icon */}
          <div className="relative flex items-center justify-center h-24 w-24">
            {/* Orbit dots */}
            <span className="orbit-dot  absolute h-2.5 w-2.5 rounded-full bg-indigo-400 opacity-70" />
            <span className="orbit-dot2 absolute h-2   w-2   rounded-full bg-violet-400 opacity-60" />
            <span className="orbit-dot3 absolute h-2   w-2   rounded-full bg-pink-400   opacity-60" />
            {/* Center icon */}
            <div
              className="animate-pulse-glow flex h-16 w-16 items-center justify-center rounded-full transition-all duration-300 z-10"
              style={{
                backgroundColor: isDragActive ? 'rgba(99,102,241,0.25)' : 'rgba(99,102,241,0.12)',
                border: `2px solid ${isDragActive ? '#6366f1' : 'rgba(99,102,241,0.4)'}`,
              }}
            >
              <Upload
                className="h-7 w-7 transition-transform duration-300"
                style={{ color: '#6366f1', transform: isDragActive ? 'translateY(-3px)' : 'translateY(0)' }}
              />
            </div>
          </div>

          <div className="text-center space-y-1 z-10 relative">
            <p className="text-lg font-bold transition-colors duration-200"
              style={{ color: isDragActive ? '#6366f1' : 'var(--text-1)' }}>
              {isDragActive ? '✨ Release to upload!' : 'Drop your CSV here'}
            </p>
            <p className="text-sm" style={{ color: 'var(--text-3)' }}>
              {isDragActive ? 'Looking good! Almost there…' : 'or click to browse your files'}
            </p>
          </div>

          {/* Tags */}
          <div className="flex items-center gap-3 text-xs z-10 relative flex-wrap justify-center">
            {[
              { icon: '📄', label: '.csv only' },
              { icon: '⚖️', label: 'any size'  },
              { icon: '⚡', label: 'instant'   },
            ].map(t => (
              <span key={t.label}
                className="flex items-center gap-1 rounded-full px-3 py-1 border font-medium"
                style={{ borderColor: 'var(--border)', backgroundColor: 'rgba(99,102,241,0.07)', color: 'var(--text-3)' }}>
                {t.icon} {t.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── UPLOADING STATE ── */}
      {status === 'uploading' && (
        <div
          className="animate-slideUp rounded-2xl border p-6 space-y-4"
          style={{ borderColor: 'rgba(99,102,241,0.35)', backgroundColor: 'rgba(99,102,241,0.06)' }}
        >
          <div className="flex items-center gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'rgba(99,102,241,0.15)' }}>
              <span className="text-2xl animate-wiggle">📂</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-1)' }}>{filename}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{fileSize} · Reading your screen time data…</p>
            </div>
            <svg className="animate-spin h-5 w-5 shrink-0" style={{ color: '#6366f1' }} viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          </div>

          {/* Shimmer progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs" style={{ color: 'var(--text-3)' }}>
              <span>🔍 Analysing data structure…</span>
              <span className="font-mono font-bold" style={{ color: '#6366f1' }}>{Math.round(progress)}%</span>
            </div>
            <div className="h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(99,102,241,0.12)' }}>
              <div
                className="h-full rounded-full shimmer-bar transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Step indicators */}
          <div className="flex gap-1 flex-wrap">
            {[
              { label: '📖 Reading CSV',      threshold: 0  },
              { label: '🔎 Detecting columns', threshold: 30 },
              { label: '🧮 Computing stats',   threshold: 55 },
              { label: '💾 Saving to store',   threshold: 80 },
            ].map(step => (
              <span key={step.label}
                className="text-xs rounded-full px-2.5 py-1 border font-medium transition-all duration-300"
                style={progress > step.threshold
                  ? { borderColor: 'rgba(99,102,241,0.4)', backgroundColor: 'rgba(99,102,241,0.15)', color: '#818cf8' }
                  : { borderColor: 'var(--border)', backgroundColor: 'transparent', color: 'var(--text-3)' }
                }>
                {progress > step.threshold ? '✓' : '○'} {step.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── SUCCESS STATE ── */}
      {status === 'success' && (
        <div
          className="animate-slideUp relative rounded-2xl border p-6 space-y-4 overflow-hidden"
          style={{ borderColor: 'rgba(16,185,129,0.4)', backgroundColor: 'rgba(16,185,129,0.07)' }}
        >
          {/* Confetti burst */}
          {showConfetti && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {['🎉','✨','🌟','💚','🎊'].map((emoji, i) => (
                <span key={i} className={`absolute text-xl confetti-${i + 1}`}>{emoji}</span>
              ))}
            </div>
          )}

          <div className="flex items-start gap-3">
            <div className="animate-bounceIn flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl"
              style={{ backgroundColor: 'rgba(16,185,129,0.15)' }}>
              🎉
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold" style={{ color: '#10b981' }}>Dataset ready! Let's go 🚀</p>
              <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-2)' }}>{filename}</p>
            </div>
            <button onClick={reset} className="shrink-0 p-1.5 rounded-lg opacity-60 hover:opacity-100 transition-opacity"
              style={{ color: 'var(--text-3)' }} title="Upload another file">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Stat pills */}
          <div className="flex flex-wrap gap-2">
            {rowCount !== null && (
              <span className="animate-slideUp-delay1 flex items-center gap-1.5 text-xs font-semibold rounded-full px-3 py-1.5 border"
                style={{ borderColor: 'rgba(16,185,129,0.35)', backgroundColor: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
                🗂️ {rowCount.toLocaleString()} rows
              </span>
            )}
            {colCount !== null && (
              <span className="animate-slideUp-delay2 flex items-center gap-1.5 text-xs font-semibold rounded-full px-3 py-1.5 border"
                style={{ borderColor: 'rgba(16,185,129,0.35)', backgroundColor: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
                📐 {colCount} columns
              </span>
            )}
            <span className="animate-slideUp-delay3 flex items-center gap-1.5 text-xs font-semibold rounded-full px-3 py-1.5 border"
              style={{ borderColor: 'rgba(16,185,129,0.35)', backgroundColor: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
              ⚡ {fileSize}
            </span>
          </div>

          <div className="animate-slideUp-delay4 flex items-center gap-2 rounded-xl p-3 text-xs font-medium"
            style={{ backgroundColor: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
            <Sparkles className="h-4 w-4 shrink-0 animate-spin" style={{ animationDuration: '3s' }} />
            Heading to Dashboard — your screen time story is being prepared ✨
          </div>
        </div>
      )}

      {/* ── ERROR STATE ── */}
      {status === 'error' && (
        <div
          className="animate-slideUp rounded-2xl border p-6 space-y-4"
          style={{ borderColor: 'rgba(239,68,68,0.4)', backgroundColor: 'rgba(239,68,68,0.07)' }}
        >
          <div className="flex items-start gap-3">
            <div className="text-3xl animate-bounceIn">😵</div>
            <div className="flex-1">
              <p className="text-sm font-bold" style={{ color: '#ef4444' }}>Oops! Upload failed</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-2)' }}>{message}</p>
            </div>
            <button onClick={reset} className="shrink-0 p-1.5 rounded-lg opacity-60 hover:opacity-100 transition-opacity"
              style={{ color: 'var(--text-3)' }}>
              <X className="h-4 w-4" />
            </button>
          </div>
          <button onClick={reset}
            className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all hover:opacity-80 flex items-center justify-center gap-2"
            style={{ backgroundColor: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.35)' }}>
            🔄 Try again
          </button>
        </div>
      )}

      {/* ── HINT ── */}
      {(status === 'idle' || status === 'error') && (
        <div className="flex items-center gap-2.5 text-xs rounded-xl p-3.5 border"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-3)' }}>
          <span className="text-base">💡</span>
          <span>
            Test with{' '}
            <code style={{ color: '#6366f1', backgroundColor: 'rgba(99,102,241,0.1)', padding: '1px 6px', borderRadius: 4 }}>
              data/screen_time_data.csv
            </code>
            {' '}from the project root
          </span>
        </div>
      )}
    </div>
  )
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
