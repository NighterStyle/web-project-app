'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { BookmarkIcon } from '@heroicons/react/24/outline'
import { setMovieStatus } from '@/app/actions/movies'
import { MovieCard } from '@/components/MovieCard'
import {
  WatchlistSortMenu,
  type WatchlistSortOption,
} from '@/components/WatchlistSortMenu'
import { cn } from '@/lib/utils'
import type { CollectionMovieItem } from '@/lib/user-movies'
import type { UserMovieStatus } from '@/types/database'

const EXIT_DURATION_MS = 220

type WatchlistStatusFilter = 'all' | 'watching' | 'watchlist'

const STATUS_FILTER_OPTIONS: readonly {
  value: WatchlistStatusFilter
  label: string
}[] = [
  { value: 'all', label: 'All' },
  { value: 'watching', label: 'Watching' },
  { value: 'watchlist', label: 'Queued' },
]

export interface WatchlistGridProps {
  initialItems: CollectionMovieItem[]
}

function getNumericId(id: string): number {
  const parsed = Number.parseInt(id, 10)
  return Number.isFinite(parsed) ? parsed : 0
}

export function WatchlistGrid({ initialItems }: WatchlistGridProps) {
  const [items, setItems] = useState<CollectionMovieItem[]>(initialItems)
  const [statusFilter, setStatusFilter] = useState<WatchlistStatusFilter>('all')
  const [sortBy, setSortBy] = useState<WatchlistSortOption>('added_desc')
  const [exitingIds, setExitingIds] = useState<Set<string>>(() => new Set())
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer)
      }
      timers.clear()
    }
  }, [])

  const sortedItems = useMemo(() => {
    const filtered =
      statusFilter === 'all'
        ? items
        : items.filter(
            (item) =>
              item.movie.userStatus === statusFilter ||
              exitingIds.has(item.movie.id)
          )
    const copy = [...filtered]

    copy.sort((a, b) => {
      if (sortBy === 'rating_desc') {
        const ratingA =
          typeof a.tmdbRating === 'number' && a.tmdbRating > 0
            ? a.tmdbRating
            : -1
        const ratingB =
          typeof b.tmdbRating === 'number' && b.tmdbRating > 0
            ? b.tmdbRating
            : -1
        if (ratingB !== ratingA) return ratingB - ratingA
      } else if (sortBy === 'year_desc') {
        const yearA =
          typeof a.movie.release_year === 'number' && a.movie.release_year > 0
            ? a.movie.release_year
            : -1
        const yearB =
          typeof b.movie.release_year === 'number' && b.movie.release_year > 0
            ? b.movie.release_year
            : -1
        if (yearB !== yearA) return yearB - yearA
      } else {
        // Date Added DESC (never uses updated_at); deterministic tmdb_id ASC tie-breaker
        const dateA = a.createdAt ? Date.parse(a.createdAt) : 0
        const dateB = b.createdAt ? Date.parse(b.createdAt) : 0
        const safeA = Number.isNaN(dateA) ? 0 : dateA
        const safeB = Number.isNaN(dateB) ? 0 : dateB
        if (safeB !== safeA) return safeB - safeA
      }

      return getNumericId(a.movie.id) - getNumericId(b.movie.id)
    })

    return copy
  }, [items, sortBy, statusFilter, exitingIds])

  async function handleStatusChange(
    movieId: string,
    nextStatus: UserMovieStatus
  ): Promise<{ error: string | null; authRequired?: boolean }> {
    const tmdbId = Number.parseInt(movieId, 10)
    if (!Number.isFinite(tmdbId) || tmdbId <= 0) {
      return { error: 'Invalid movie ID.' }
    }

    const previousItem = items.find((item) => item.movie.id === movieId)

    if (nextStatus === 'watched') {
      // Smoothly fade & scale down before removing from the watchlist grid
      setItems((prev) =>
        prev.map((item) =>
          item.movie.id === movieId
            ? {
                ...item,
                movie: {
                  ...item.movie,
                  userStatus: 'watched',
                  status: 'WATCHED',
                  watched: true,
                  progress: 100,
                },
              }
            : item
        )
      )
      setExitingIds((prev) => {
        const next = new Set(prev)
        next.add(movieId)
        return next
      })

      const existingTimer = timersRef.current.get(movieId)
      if (existingTimer) clearTimeout(existingTimer)

      const startedAt = Date.now()
      const res = await setMovieStatus(tmdbId, 'watched')
      if (res.authRequired || res.error) {
        setExitingIds((prev) => {
          const next = new Set(prev)
          next.delete(movieId)
          return next
        })
        if (previousItem) {
          setItems((prev) =>
            prev.map((item) =>
              item.movie.id === movieId ? previousItem : item
            )
          )
        }
        return { error: res.error, authRequired: res.authRequired }
      }

      const remainingMs = Math.max(
        0,
        EXIT_DURATION_MS - (Date.now() - startedAt)
      )
      const timer = setTimeout(() => {
        setItems((prev) => prev.filter((item) => item.movie.id !== movieId))
        setExitingIds((prev) => {
          const next = new Set(prev)
          next.delete(movieId)
          return next
        })
        timersRef.current.delete(movieId)
      }, remainingMs)
      timersRef.current.set(movieId, timer)

      return { error: null }
    }

    // Update watching <-> watchlist strictly in place with zero reordering
    setItems((prev) =>
      prev.map((item) =>
        item.movie.id === movieId
          ? {
              ...item,
              movie: {
                ...item.movie,
                userStatus: nextStatus,
                status: nextStatus === 'watching' ? 'WATCHING' : 'QUEUED',
                watched: false,
                progress: 0,
              },
            }
          : item
      )
    )

    const res = await setMovieStatus(tmdbId, nextStatus)
    if (res.authRequired || res.error) {
      if (previousItem) {
        setItems((prev) =>
          prev.map((item) => (item.movie.id === movieId ? previousItem : item))
        )
      }
      return { error: res.error, authRequired: res.authRequired }
    }

    return { error: null }
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-20 text-center">
        <BookmarkIcon className="h-10 w-10 text-[#2EE59D]/50" />
        <h2 className="font-display mt-4 text-lg font-semibold tracking-[0.1em] text-[#E6EFEF] uppercase">
          Your Watchlist Is Empty
        </h2>
        <p className="mt-2 max-w-sm text-xs text-[#8FA5A6]">
          Add films from the dashboard or discover catalog to start tracking what you want to watch next.
        </p>
        <Link
          href="/discover"
          className="mt-6 inline-flex items-center rounded-lg border border-[#2EE59D]/60 bg-[#1E8A63]/35 px-5 py-2 text-xs font-semibold tracking-[0.12em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/60"
        >
          Browse Discover
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#8FA5A6] tabular-nums">
          {sortedItems.length} {sortedItems.length === 1 ? 'film' : 'films'}
        </span>
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Filter watchlist by status"
            className="inline-grid h-9 grid-cols-3 items-center gap-1 rounded-lg border border-[#223638] bg-[#0D1617]/80 p-1 backdrop-blur-md"
          >
            {STATUS_FILTER_OPTIONS.map((option) => {
              const isActive = statusFilter === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setStatusFilter(option.value)}
                  className={cn(
                    'inline-flex h-full items-center justify-center rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2EE59D]/70',
                    isActive
                      ? 'bg-[#2EE59D]/15 text-[#2EE59D]'
                      : 'text-[#8FA5A6] hover:bg-white/5 hover:text-[#E6EFEF]'
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
          <WatchlistSortMenu value={sortBy} onChange={setSortBy} />
        </div>
      </div>

      {sortedItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-14 text-center">
          <p className="text-xs text-[#8FA5A6]">
            No {statusFilter === 'watching' ? 'watching' : 'queued'} films yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {sortedItems.map(({ movie }, idx) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              actionMode="watchlist"
              isExiting={exitingIds.has(movie.id)}
              toneIndex={idx}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default WatchlistGrid
