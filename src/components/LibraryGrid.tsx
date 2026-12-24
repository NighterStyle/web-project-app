'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { CheckCircleIcon } from '@heroicons/react/24/outline'
import { MovieCard } from '@/components/MovieCard'
import {
  WatchlistSortMenu,
  type SortMenuOption,
} from '@/components/WatchlistSortMenu'
import type { CollectionMovieItem } from '@/lib/user-movies'

export type LibrarySortOption =
  | 'added_desc'
  | 'user_rating_desc'
  | 'tmdb_rating_desc'
  | 'year_desc'

const LIBRARY_SORT_OPTIONS: readonly SortMenuOption<LibrarySortOption>[] = [
  { value: 'added_desc', label: 'Date Added' },
  { value: 'user_rating_desc', label: 'My Rating (Highest)' },
  { value: 'tmdb_rating_desc', label: 'TMDB Rating (Highest)' },
  { value: 'year_desc', label: 'Release Date (Newest)' },
]

export interface LibraryGridProps {
  items: CollectionMovieItem[]
}

function getNumericId(id: string): number {
  const parsed = Number.parseInt(id, 10)
  return Number.isFinite(parsed) ? parsed : 0
}

export function LibraryGrid({ items }: LibraryGridProps) {
  const [sortBy, setSortBy] = useState<LibrarySortOption>('added_desc')

  const sortedItems = useMemo(() => {
    const copy = [...items]

    copy.sort((a, b) => {
      if (sortBy === 'user_rating_desc') {
        const myA =
          typeof a.userRating === 'number' && a.userRating > 0
            ? a.userRating
            : -1
        const myB =
          typeof b.userRating === 'number' && b.userRating > 0
            ? b.userRating
            : -1
        if (myB !== myA) return myB - myA
        const tmdbDiff = (b.tmdbRating ?? 0) - (a.tmdbRating ?? 0)
        if (tmdbDiff !== 0) return tmdbDiff
      } else if (sortBy === 'tmdb_rating_desc') {
        const tmdbA =
          typeof a.tmdbRating === 'number' && a.tmdbRating > 0
            ? a.tmdbRating
            : -1
        const tmdbB =
          typeof b.tmdbRating === 'number' && b.tmdbRating > 0
            ? b.tmdbRating
            : -1
        if (tmdbB !== tmdbA) return tmdbB - tmdbA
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
        const dateA = a.createdAt ? Date.parse(a.createdAt) : 0
        const dateB = b.createdAt ? Date.parse(b.createdAt) : 0
        const safeA = Number.isNaN(dateA) ? 0 : dateA
        const safeB = Number.isNaN(dateB) ? 0 : dateB
        if (safeB !== safeA) return safeB - safeA
      }

      return getNumericId(a.movie.id) - getNumericId(b.movie.id)
    })

    return copy
  }, [items, sortBy])

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-20 text-center">
        <CheckCircleIcon className="h-10 w-10 text-[#2EE59D]/50" />
        <h2 className="font-display mt-4 text-lg font-semibold tracking-[0.1em] text-[#E6EFEF] uppercase">
          No Watched Films Yet
        </h2>
        <p className="mt-2 max-w-sm text-xs text-[#8FA5A6]">
          Mark movies as watched to build your personal library and increase your curator level.
        </p>
        <Link
          href="/discover"
          className="mt-6 inline-flex items-center rounded-lg border border-[#2EE59D]/60 bg-[#1E8A63]/35 px-5 py-2 text-xs font-semibold tracking-[0.12em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/60"
        >
          Explore Films
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#8FA5A6] tabular-nums">
          {items.length} {items.length === 1 ? 'film' : 'films'}
        </span>
        <WatchlistSortMenu
          value={sortBy}
          onChange={setSortBy}
          options={LIBRARY_SORT_OPTIONS}
          ariaLabelPrefix="Sort library by"
        />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {sortedItems.map(({ movie }, idx) => (
          <MovieCard key={movie.id} movie={movie} toneIndex={idx} />
        ))}
      </div>
    </div>
  )
}

export default LibraryGrid
