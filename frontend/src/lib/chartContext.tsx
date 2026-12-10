import { createContext, useContext, useState, useCallback, useRef } from 'react'
import type { ChartSnapshot } from '@/hooks/useChartCapture'

interface ChartContextValue {
  snapshots: ChartSnapshot[]
  capturing: boolean
  setCapturing: (v: boolean) => void
  // Returns snapshots directly — no stale state issue
  captureAndGet: (() => Promise<ChartSnapshot[]>) | null
  setCaptureAndGet: (fn: () => Promise<ChartSnapshot[]>) => void
  // Legacy compat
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
  const [snapshots, setSnapshots]   = useState<ChartSnapshot[]>([])
  const [capturing, setCapturing]   = useState(false)

  // Use refs to avoid stale closures
  const captureAndGetRef = useRef<(() => Promise<ChartSnapshot[]>) | null>(null)
  const captureAllRef    = useRef<(() => Promise<void>) | null>(null)

  const [, forceUpdate] = useState(0)

  const setCaptureAndGet = useCallback((fn: () => Promise<ChartSnapshot[]>) => {
    captureAndGetRef.current = fn
    forceUpdate(n => n + 1)
  }, [])

  const setCaptureAll = useCallback((fn: () => Promise<void>) => {
    captureAllRef.current = fn
    forceUpdate(n => n + 1)
  }, [])

  // Wrap ref values as stable function references for consumers
  const captureAndGet = captureAndGetRef.current
    ? async () => {
        setCapturing(true)
        const snaps = await captureAndGetRef.current!()
        setSnapshots(snaps)
        setCapturing(false)
        return snaps
      }
    : null

  const captureAll = captureAllRef.current
    ? async () => {
        setCapturing(true)
        await captureAllRef.current!()
        setCapturing(false)
      }
    : null

  return (
    <ChartContext.Provider value={{
      snapshots, capturing, setCapturing,
      captureAndGet, setCaptureAndGet,
      captureAll, setCaptureAll,
    }}>
      {children}
    </ChartContext.Provider>
  )
}

export const useChartContext = () => useContext(ChartContext)
