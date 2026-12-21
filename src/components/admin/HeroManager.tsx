'use client'

import { useState, useTransition } from 'react'
import {
  MagnifyingGlassIcon,
  SparklesIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import { FilmIcon, StarIcon } from '@heroicons/react/24/solid'
import {
  clearFeaturedHero,
  searchMoviesForHero,
  setFeaturedHero,
} from '@/app/actions/admin'
import type { Movie } from '@/types/movie'

export interface CurrentFeaturedHero {
  id: number
  title: string
  year: number | null
  rating: string
  posterUrl: string | null
}

export interface HeroManagerProps {
  currentHero: CurrentFeaturedHero | null
}

export function HeroManager({ currentHero }: HeroManagerProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Movie[]>([])
  const [activeHero, setActiveHero] = useState<CurrentFeaturedHero | null>(
    currentHero
  )
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSearching, startSearch] = useTransition()
  const [isSaving, startSave] = useTransition()

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setMessage(null)

    startSearch(async () => {
      const res = await searchMoviesForHero(query)
      if (res.error) {
        setError(res.error)
        setResults([])
        return
      }
      setResults(res.movies)
      if (res.movies.length === 0 && query.trim()) {
        setMessage('No matching TMDB movies found.')
      }
    })
  }

  function handleSelectHero(movie: Movie) {
    const tmdbId = Number.parseInt(movie.id, 10)
    if (!Number.isFinite(tmdbId)) return

    setError(null)
    setMessage(null)

    startSave(async () => {
      const res = await setFeaturedHero(tmdbId)
      if (res.error) {
        setError(res.error)
        return
      }

      setActiveHero({
        id: tmdbId,
        title: movie.title,
        year: movie.release_year ?? null,
        rating: (movie.rating ?? 0).toFixed(1),
        posterUrl: movie.poster_url ?? null,
      })
      setMessage(`Featured hero updated to "${movie.title}".`)
    })
  }

  function handleClearHero() {
    setError(null)
    setMessage(null)

    startSave(async () => {
      const res = await clearFeaturedHero()
      if (res.error) {
        setError(res.error)
        return
      }
      setActiveHero(null)
      setMessage('Hero override cleared. Homepage now uses trending films.')
    })
  }

  return (
    <div className="space-y-5 rounded-xl border border-[#223638] bg-[#142123]/85 p-5 sm:p-6">
      {/* Current Override */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#223638] bg-[#0D1617]/80 p-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="h-16 w-11 shrink-0 overflow-hidden rounded border border-[#223638] bg-[#142123]">
            {activeHero?.posterUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={activeHero.posterUrl}
                alt={activeHero.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <FilmIcon className="h-5 w-5 text-[#223638]" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-medium tracking-[0.14em] text-[#2EE59D] uppercase">
              Active Hero Override
            </p>
            {activeHero ? (
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-semibold text-[#E6EFEF]">
                  {activeHero.title}
                </span>
                {activeHero.year && (
                  <span className="text-xs text-[#8FA5A6]">
                    ({activeHero.year})
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-xs text-[#E6EFEF]">
                  <StarIcon className="h-3 w-3 text-[#F5B942]" />
                  {activeHero.rating}
                </span>
              </div>
            ) : (
              <p className="mt-0.5 text-xs text-[#8FA5A6]">
                None set — Homepage automatically features the top trending movie.
              </p>
            )}
          </div>
        </div>

        {activeHero && (
          <button
            type="button"
            disabled={isSaving}
            onClick={handleClearHero}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#223638] bg-[#142123] px-3 py-1.5 text-xs text-[#8FA5A6] transition-colors hover:border-red-500/40 hover:text-red-300 disabled:opacity-60"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            <span>Reset to Trending</span>
          </button>
        )}
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="flex gap-2.5">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8FA5A6]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search TMDB to pin a Hero movie..."
            className="h-9 w-full rounded-lg border border-[#223638] bg-[#0D1617] pr-3.5 pl-10 text-xs text-[#E6EFEF] placeholder:text-[#8FA5A6]/65 focus:border-[#2EE59D] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={isSearching}
          className="h-9 shrink-0 rounded-lg border border-[#2EE59D]/60 bg-[#1E8A63]/35 px-4 text-xs font-semibold tracking-[0.1em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/60 disabled:opacity-60"
        >
          {isSearching ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-xs text-[#2EE59D]">
          {message}
        </p>
      )}

      {/* Search Results */}
      {results.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {results.map((movie) => {
            const isPinned =
              activeHero !== null && String(activeHero.id) === movie.id
            return (
              <div
                key={movie.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#223638] bg-[#0D1617]/75 p-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-14 w-10 shrink-0 overflow-hidden rounded border border-[#223638] bg-[#142123]">
                    {movie.poster_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={movie.poster_url}
                        alt={movie.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <FilmIcon className="h-4 w-4 text-[#223638]" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#E6EFEF]">
                      {movie.title}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#8FA5A6]">
                      {movie.release_year ?? '—'} • ★{' '}
                      {(movie.rating ?? 0).toFixed(1)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isSaving || isPinned}
                  onClick={() => handleSelectHero(movie)}
                  className={
                    isPinned
                      ? 'inline-flex shrink-0 items-center gap-1 rounded-md border border-[#2EE59D]/50 bg-[#1E8A63]/25 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-[#2EE59D] uppercase'
                      : 'inline-flex shrink-0 items-center gap-1 rounded-md border border-[#223638] bg-[#142123] px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-[#E6EFEF] uppercase transition-colors hover:border-[#2EE59D] hover:text-[#2EE59D] disabled:opacity-60'
                  }
                >
                  <SparklesIcon className="h-3 w-3" />
                  <span>{isPinned ? 'Active' : 'Pin'}</span>
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default HeroManager
