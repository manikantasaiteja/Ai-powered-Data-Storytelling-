import { useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import { FileText, Upload, X, Loader } from 'lucide-react'

// Point the worker at the bundled file
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

interface PdfUploaderProps {
  onTextExtracted: (text: string, filename: string) => void
  onClear: () => void
  filename?: string
}

export function PdfUploader({ onTextExtracted, onClear, filename }: PdfUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState('')

  async function handleFile(file: File) {
    if (!file.name.endsWith('.pdf')) {
      setError('Only PDF files are supported.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const arrayBuffer = await file.arrayBuffer()
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
      const pages: string[] = []

      for (let i = 1; i <= pdf.numPages; i++) {
        const page    = await pdf.getPage(i)
        const content = await page.getTextContent()
        const pageText = content.items
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((item: any) => item.str)
          .join(' ')
        pages.push(pageText)
      }

      const fullText = pages.join('\n\n').replace(/\s+/g, ' ').trim()
      if (!fullText) {
        setError('No readable text found in this PDF. It may be scanned/image-based.')
        return
      }
      onTextExtracted(fullText, file.name)
    } catch {
      setError('Failed to read PDF. Please try another file.')
    } finally {
      setLoading(false)
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    // reset so same file can be re-uploaded
    e.target.value = ''
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  return (
    <div className="space-y-2">
      {/* If a file is already loaded — show chip + clear */}
      {filename ? (
        <div
          className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium"
          style={{ borderColor: 'rgba(99,102,241,0.35)', backgroundColor: 'rgba(99,102,241,0.08)', color: 'var(--text-1)' }}
        >
          <FileText className="h-4 w-4 shrink-0" style={{ color: '#6366f1' }} />
          <span className="flex-1 truncate">{filename}</span>
          <button
            onClick={onClear}
            className="rounded p-0.5 transition-colors hover:bg-red-500/15"
            title="Remove PDF"
          >
            <X className="h-3.5 w-3.5" style={{ color: 'var(--text-3)' }} />
          </button>
          <button
            onClick={() => inputRef.current?.click()}
            className="text-xs underline shrink-0"
            style={{ color: '#6366f1' }}
          >
            Replace
          </button>
        </div>
      ) : (
        /* Drop zone */
        <div
          onDragOver={e => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-3 rounded-lg border-2 border-dashed px-4 py-3 cursor-pointer transition-all duration-200 hover:border-indigo-500/60"
          style={{ borderColor: 'var(--border)' }}
        >
          {loading ? (
            <Loader className="h-5 w-5 animate-spin shrink-0" style={{ color: '#6366f1' }} />
          ) : (
            <Upload className="h-5 w-5 shrink-0" style={{ color: '#6366f1' }} />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium" style={{ color: 'var(--text-1)' }}>
              {loading ? 'Reading PDF…' : 'Upload Human Written Story (PDF)'}
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
              Drag & drop or click · PDF only
            </p>
          </div>
        </div>
      )}

      {/* Hidden input */}
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={handleChange}
      />

      {/* Error */}
      {error && (
        <p className="text-xs px-1" style={{ color: '#ef4444' }}>{error}</p>
      )}
    </div>
  )
}
