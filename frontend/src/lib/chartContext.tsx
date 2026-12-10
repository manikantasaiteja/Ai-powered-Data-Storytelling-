import { createContext, useContext, useState, useCallback, useRef } from 'react'
import type { ChartSnapshot } from '@/hooks/useChartCapture'

interface ChartContextValue {
  snapshots: ChartSnapshot[]
  capturing: boolean
  setCapturing: (v: boolean) => void
  captureAndGet: (() => Promise<ChartSnapshot[]>) | null
  setCaptureAndGet: (fn: () => Promise<ChartSnapshot[]>) => void
  captureAll: (() => Promise<void>) | null
  setCaptureAll: (fn: () => Promise<void>) => void
}

const ChartContext = createContext<ChartContextValue>({
  snapshots: [],
  capturing: false,
  setCapturing: () => {},
  captureAndGet: null,
  setCaptureAndGet: () => {},
  captureAll: null,
  setCaptureAll: () => {},
})

export function ChartProvider({ children }: { children: React.ReactNode }) {
  const [snapshots, setSnapshots] = useState<ChartSnapshot[]>([])
  const [capturing, setCapturing] = useState(false)

  // Store the latest functions in refs to avoid stale closures
  const captureAndGetRef = useRef<(() => Promise<ChartSnapshot[]>) | null>(null)
  const captureAllRef    = useRef<(() => Promise<void>) | null>(null)

  // Track whether the refs have been populated so the context value can expose them
  const [hasCaptureAndGet, setHasCaptureAndGet] = useState(false)
  const [hasCaptureAll,    setHasCaptureAll]    = useState(false)

  const setCaptureAndGet = useCallback((fn: () => Promise<ChartSnapshot[]>) => {
    captureAndGetRef.current = fn
    setHasCaptureAndGet(true)
  }, [])

  const setCaptureAll = useCallback((fn: () => Promise<void>) => {
    captureAllRef.current = fn
    setHasCaptureAll(true)
  }, [])

  // Stable wrappers that always call the latest ref values
  const captureAndGetWrapper = useCallback(async () => {
    if (!captureAndGetRef.current) return []
    setCapturing(true)
    const snaps = await captureAndGetRef.current()
    setSnapshots(snaps)
    setCapturing(false)
    return snaps
  }, [])

  const captureAllWrapper = useCallback(async () => {
    if (!captureAllRef.current) return
    setCapturing(true)
    await captureAllRef.current()
    setCapturing(false)
  }, [])

  return (
    <ChartContext.Provider value={{
      snapshots,
      capturing,
      setCapturing,
      captureAndGet: hasCaptureAndGet ? captureAndGetWrapper : null,
      setCaptureAndGet,
      captureAll: hasCaptureAll ? captureAllWrapper : null,
      setCaptureAll,
    }}>
      {children}
    </ChartContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useChartContext = () => useContext(ChartContext)
