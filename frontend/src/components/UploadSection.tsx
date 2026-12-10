import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, CheckCircle, AlertCircle, FileText } from 'lucide-react'
import { uploadCSV } from '@/lib/api'

interface UploadSectionProps {
  onUploadSuccess: (datasetId: string) => void
}

export function UploadSection({ onUploadSuccess }: UploadSectionProps) {
  const [status, setStatus]   = useState<'idle' | 'uploading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [filename, setFilename] = useState('')

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return
    setFilename(file.name)
    setStatus('uploading')
    setMessage('')
    try {
      const res = await uploadCSV(file)
      setStatus('success')
      setMessage(res.message)
      onUploadSuccess(res.dataset_id)
    } catch (err: unknown) {
      setStatus('error')
      setMessage(err instanceof Error ? err.message : 'Upload failed. Make sure the backend is running.')
    }
  }, [onUploadSuccess])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false,
  })

  return (
    <div className="space-y-4">

      {/* Drop zone */}
      <div
        {...getRootProps()}
        className="relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 cursor-pointer transition-all duration-200"
        style={{
          borderColor: isDragActive ? '#6366f1' : 'var(--border)',
          backgroundColor: isDragActive ? 'rgba(99,102,241,0.07)' : 'transparent',
        }}
      >
        <input {...getInputProps()} />

        <div className="flex h-14 w-14 items-center justify-center rounded-full"
          style={{ backgroundColor: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)' }}>
          <Upload className="h-6 w-6" style={{ color: '#6366f1' }} />
        </div>

        <div className="text-center">
          <p className="font-medium" style={{ color: 'var(--text-1)' }}>
            {isDragActive ? 'Drop your CSV here…' : 'Drag & drop your CSV file'}
          </p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-3)' }}>or click to browse</p>
        </div>

        <p className="text-xs" style={{ color: 'var(--text-3)' }}>Accepts .csv files</p>
      </div>

      {/* Status: uploading */}
      {status === 'uploading' && (
        <StatusBox color="indigo">
          <svg className="animate-spin h-5 w-5 shrink-0" style={{ color: '#6366f1' }} viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          <div>
            <p className="text-sm font-medium" style={{ color: '#6366f1' }}>Uploading {filename}…</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>Parsing and storing in Supabase</p>
          </div>
        </StatusBox>
      )}

      {/* Status: success */}
      {status === 'success' && (
        <StatusBox color="emerald">
          <CheckCircle className="h-5 w-5 shrink-0" style={{ color: '#10b981' }} />
          <div>
            <p className="text-sm font-medium" style={{ color: '#10b981' }}>Upload successful</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-2)' }}>{message}</p>
          </div>
        </StatusBox>
      )}

      {/* Status: error */}
      {status === 'error' && (
        <StatusBox color="red">
          <AlertCircle className="h-5 w-5 shrink-0" style={{ color: '#ef4444' }} />
          <div>
            <p className="text-sm font-medium" style={{ color: '#ef4444' }}>Upload failed</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-2)' }}>{message}</p>
          </div>
        </StatusBox>
      )}

      {/* Hint */}
      <div
        className="flex items-center gap-2 text-xs rounded-lg p-3 border"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-3)' }}
      >
        <FileText className="h-4 w-4 shrink-0" />
        <span>
          Use{' '}
          <code style={{ color: '#6366f1', backgroundColor: 'rgba(99,102,241,0.1)', padding: '0 4px', borderRadius: 4 }}>
            data/screen_time_data.csv
          </code>{' '}
          from the project root to test
        </span>
      </div>
    </div>
  )
}

/* ── helper ── */
const borderColors: Record<string, string> = {
  indigo: 'rgba(99,102,241,0.3)',
  emerald: 'rgba(16,185,129,0.3)',
  red: 'rgba(239,68,68,0.3)',
}
const bgColors: Record<string, string> = {
  indigo: 'rgba(99,102,241,0.07)',
  emerald: 'rgba(16,185,129,0.07)',
  red: 'rgba(239,68,68,0.07)',
}

function StatusBox({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <div
      className="flex items-start gap-3 rounded-lg border p-4"
      style={{ borderColor: borderColors[color], backgroundColor: bgColors[color] }}
    >
      {children}
    </div>
  )
}
