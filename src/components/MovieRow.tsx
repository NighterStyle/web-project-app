'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import { Movie } from '@/types/movie'
import { MovieCard } from '@/components/MovieCard'
import { cn } from '@/lib/utils'

export interface MovieRowProps {
  title: string
  movies: Movie[]
  highlightFirst?: boolean
  className?: string
}

export function MovieRow({
  title,
  movies,
  highlightFirst = false,
  className,
}: MovieRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const rafRef = useRef<number | null>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateEdgeFocus = useCallback(() => {
    const container = scrollRef.current
    if (!container) return

    const { scrollLeft, scrollWidth, clientWidth } = container
    setCanScrollLeft(scrollLeft > 4)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4)

    const containerRect = container.getBoundingClientRect()
    const fadeZone = 96

    cardRefs.current.forEach((card) => {
      if (!card) return
      const rect = card.getBoundingClientRect()
      const cardWidth = rect.width || 1

      // Visible portion inside the scroll container
      const visibleLeft = Math.max(rect.left, containerRect.left)
      const visibleRight = Math.min(rect.right, containerRect.right)
      const visibleWidth = Math.max(0, visibleRight - visibleLeft)
      const visibilityRatio = Math.min(1, visibleWidth / cardWidth)

      // Smooth focus ramp based on distance from the clipped edges
      const leftDist = Math.max(0, rect.left - containerRect.left)
      const rightDist = Math.max(0, containerRect.right - rect.right)
      const edgeProximity =
        visibilityRatio < 0.99
          ? visibilityRatio
          : Math.min(1, Math.min(leftDist, rightDist) / fadeZone + 0.65)

      const focus = Math.max(0, Math.min(1, edgeProximity))
      const opacity = 0.42 + focus * 0.58
      const scale = 0.955 + focus * 0.045
      const blurPx = (1 - focus) * 2.2

      card.style.opacity = opacity.toFixed(3)
      card.style.transform = `scale(${scale.toFixed(4)})`
      card.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : 'none'
    })
  }, [])

  const handleScroll = useCallback(() => {
    if (rafRef.current !== null) return
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      updateEdgeFocus()
    })
  }, [updateEdgeFocus])

  useEffect(() => {
    const container = scrollRef.current
    if (!container) return

    updateEdgeFocus()

    const observer = new ResizeObserver(() => {
      updateEdgeFocus()
    })
    observer.observe(container)

    return () => {
      observer.disconnect()
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
      }
    }
  }, [updateEdgeFocus, movies.length])

  function scrollByDirection(direction: 'left' | 'right') {
    const container = scrollRef.current
    if (!container) return
    const offset = direction === 'left' ? -420 : 420
    container.scrollBy({ left: offset, behavior: 'smooth' })
  }

  return (
    <section className={cn('w-full', className)}>
      {/* Header Row */}
      <div className="mb-3 flex items-center gap-4">
        <h2 className="font-display shrink-0 text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase sm:text-[15px]">
          {title}
        </h2>
        <div className="h-px flex-1 bg-[#223638]" />
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollByDirection('left')}
            disabled={!canScrollLeft}
            aria-label={`Scroll ${title} left`}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-md border border-[#223638] bg-[#142123] text-[#8FA5A6] transition-colors',
              canScrollLeft
                ? 'hover:border-[#2EE59D]/60 hover:text-[#2EE59D]'
                : 'cursor-not-allowed opacity-40'
            )}
          >
            <ChevronLeftIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDirection('right')}
            disabled={!canScrollRight}
            aria-label={`Scroll ${title} right`}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-md border border-[#223638] bg-[#142123] text-[#8FA5A6] transition-colors',
              canScrollRight
                ? 'hover:border-[#2EE59D]/60 hover:text-[#2EE59D]'
                : 'cursor-not-allowed opacity-40'
            )}
          >
            <ChevronRightIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Carousel Viewport with Liquid-Glass Edge Veils */}
      <div className="relative">
        {/* Left frosted liquid-glass veil */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-0 left-0 z-20 w-24 transition-opacity duration-300 sm:w-32',
            canScrollLeft ? 'opacity-100' : 'opacity-0'
          )}
        >
          <div
            className="absolute inset-0 backdrop-blur-[5px]"
            style={{
              maskImage: 'linear-gradient(to right, black 0%, black 22%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to right, black 0%, black 22%, transparent 100%)',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D1617]/85 via-[#0D1617]/40 to-transparent" />
          <div className="absolute inset-y-3 left-0 w-px bg-gradient-to-b from-transparent via-[#2EE59D]/30 to-transparent" />
        </div>

        {/* Right frosted liquid-glass veil */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-0 right-0 z-20 w-24 transition-opacity duration-300 sm:w-32',
            canScrollRight ? 'opacity-100' : 'opacity-0'
          )}
        >
          <div
            className="absolute inset-0 backdrop-blur-[5px]"
            style={{
              maskImage: 'linear-gradient(to left, black 0%, black 22%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to left, black 0%, black 22%, transparent 100%)',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#0D1617]/85 via-[#0D1617]/40 to-transparent" />
          <div className="absolute inset-y-3 right-0 w-px bg-gradient-to-b from-transparent via-[#2EE59D]/30 to-transparent" />
        </div>

        {/* Horizontal Card Track */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="no-scrollbar flex gap-3.5 overflow-x-auto px-1.5 py-3"
        >
          {movies.map((movie, index) => (
            <div
              key={movie.id}
              ref={(el) => {
                cardRefs.current[index] = el
              }}
              className="w-[148px] shrink-0 origin-center transition-[opacity,transform,filter] duration-150 ease-out will-change-[transform,opacity,filter] sm:w-[162px] lg:w-[168px]"
            >
              <MovieCard
                movie={movie}
                isActive={highlightFirst && index === 0}
                toneIndex={index}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default MovieRow
