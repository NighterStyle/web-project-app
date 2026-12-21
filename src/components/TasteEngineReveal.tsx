'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const STATUS_MESSAGES = [
  'Analyzing your rated & liked films...',
  'Mapping themes, genres & directors...',
  'Curating your personalized reels...',
]

const MESSAGE_INTERVAL_MS = 500
const DEFAULT_MIN_DURATION_MS = 1550

export interface TasteEngineLoaderProps {
  className?: string
}

export function TasteEngineLoader({ className }: TasteEngineLoaderProps) {
  const [messageIndex, setMessageIndex] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMessageIndex((prev) =>
        prev < STATUS_MESSAGES.length - 1 ? prev + 1 : prev
      )
    }, MESSAGE_INTERVAL_MS)

    return () => {
      window.clearInterval(timer)
    }
  }, [])

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'relative flex min-h-[60vh] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-[#223638] bg-[#0D1617]/95 px-6 py-20 text-center shadow-[inset_0_0_60px_rgba(0,0,0,0.45)]',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(46,229,157,0.16)_0%,transparent_70%)] blur-2xl"
      />

      <div className="relative flex h-14 w-14 items-center justify-center">
        <div className="h-14 w-14 rounded-full border border-[#223638]" />
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[#2EE59D] border-r-[#2EE59D]/40 shadow-[0_0_22px_-2px_rgba(46,229,157,0.55)]" />
        <div className="absolute h-2.5 w-2.5 rounded-full bg-[#2EE59D] shadow-[0_0_12px_rgba(46,229,157,0.9)]" />
      </div>

      <p className="font-display relative mt-6 text-xs font-semibold tracking-[0.22em] text-[#2EE59D] uppercase">
        Calculating Your Taste
      </p>

      <p className="relative mt-2.5 h-5 text-xs text-[#8FA5A6] transition-opacity duration-200 sm:text-sm">
        {STATUS_MESSAGES[messageIndex]}
      </p>

      <div className="relative mt-5 flex items-center gap-1.5" aria-hidden="true">
        {STATUS_MESSAGES.map((_, idx) => (
          <span
            key={idx}
            className={cn(
              'h-1 rounded-full transition-all duration-300',
              idx === messageIndex
                ? 'w-6 bg-[#2EE59D] shadow-[0_0_8px_rgba(46,229,157,0.75)]'
                : idx < messageIndex
                  ? 'w-2.5 bg-[#2EE59D]/45'
                  : 'w-1.5 bg-[#223638]'
            )}
          />
        ))}
      </div>
    </div>
  )
}

export interface TasteEngineRevealProps {
  children: React.ReactNode
  minDurationMs?: number
  className?: string
}

export function TasteEngineReveal({
  children,
  minDurationMs = DEFAULT_MIN_DURATION_MS,
  className,
}: TasteEngineRevealProps) {
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRevealed(true)
    }, minDurationMs)

    return () => {
      window.clearTimeout(timer)
    }
  }, [minDurationMs])

  if (!revealed) {
    return <TasteEngineLoader className={className} />
  }

  return (
    <div
      className={cn(
        'transition-opacity duration-500 ease-out starting:opacity-0 opacity-100',
        className
      )}
    >
      {children}
    </div>
  )
}

export default TasteEngineReveal
