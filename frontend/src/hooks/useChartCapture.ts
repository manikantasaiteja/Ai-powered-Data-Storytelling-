import { useCallback, useRef } from 'react'

export interface ChartSnapshot {
  id: string
  title: string
  dataUrl: string
}

/**
 * Attach `ref` to any DOM element you want to capture.
 * Call `captureAll()` to get an array of { id, title, dataUrl } snapshots.
 */
export function useChartCapture() {
  const refs = useRef<Map<string, { el: HTMLDivElement; title: string }>>(new Map())

  const register = useCallback(
    (id: string, title: string) => (el: HTMLDivElement | null) => {
      if (el) refs.current.set(id, { el, title })
      else refs.current.delete(id)
    },
    []
  )

  const captureAll = useCallback(async (): Promise<ChartSnapshot[]> => {
    const html2canvas = (await import('html2canvas')).default
    const snapshots: ChartSnapshot[] = []

    for (const [id, { el, title }] of refs.current.entries()) {
      try {
        const canvas = await html2canvas(el, {
          backgroundColor: null,
          scale: 1.5,
          logging: false,
          useCORS: true,
        })
        snapshots.push({ id, title, dataUrl: canvas.toDataURL('image/png') })
      } catch {
        // skip failed captures silently
      }
    }
    return snapshots
  }, [])

  return { register, captureAll }
}
