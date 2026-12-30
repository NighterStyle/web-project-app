import { Suspense } from 'react'
import { connection } from 'next/server'
import { FilmIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { MovieCard } from '@/components/MovieCard'
import { searchTmdbMovies } from '@/lib/tmdb'
import { applyUserTrackingToMovies } from '@/lib/user-movies'

interface SearchPageProps {
  searchParams: Promise<{
    q?: string
  }>
}

function SearchGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="aspect-[2/3] animate-pulse rounded-lg border border-[#223638] bg-[#142123]/60"
        />
      ))}
    </div>
  )
}

async function SearchResultsGrid({ q }: { q: string }) {
  const rawMovies = await searchTmdbMovies(q)
  const movies = await applyUserTrackingToMovies(rawMovies)

  return (
    <div className="space-y-4">
      <p className="text-xs text-[#8FA5A6]">
        Showing results for{' '}
        <span className="font-medium text-[#2EE59D]">&ldquo;{q}&rdquo;</span> (
        {movies.length})
      </p>

      {movies.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-20 text-center">
          <FilmIcon className="h-10 w-10 text-[#2EE59D]/50" />
          <h2 className="font-display mt-4 text-lg font-semibold tracking-[0.1em] text-[#E6EFEF] uppercase">
            No Films Found
          </h2>
          <p className="mt-2 max-w-sm text-xs text-[#8FA5A6]">
            No matches for &ldquo;{q}&rdquo;. Try searching for another film
            title.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {movies.map((movie, idx) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              toneIndex={idx}
              searchQuery={q}
            />
          ))}
        </div>
      )}
    </div>
  )
}

async function SearchContent({ searchParams }: SearchPageProps) {
  await connection()
  const params = await searchParams
  const q = typeof params.q === 'string' ? params.q.trim() : ''

  return (
    <div className="space-y-6">
      <form
        action="/search"
        method="GET"
        className="relative sm:hidden"
        role="search"
      >
        <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8FA5A6]" />
        <input
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search any film title..."
          aria-label="Search films"
          className="h-10 w-full rounded-full border border-[#223638] bg-[#142123]/80 pr-4 pl-10 text-xs text-[#E6EFEF] placeholder:text-[#8FA5A6]/80 transition-colors focus:border-[#2EE59D]/60 focus:outline-none"
        />
      </form>

      {q ? (
        <Suspense key={q} fallback={<SearchGridSkeleton />}>
          <SearchResultsGrid q={q} />
        </Suspense>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-20 text-center">
          <MagnifyingGlassIcon className="h-10 w-10 text-[#2EE59D]/50" />
          <h2 className="font-display mt-4 text-lg font-semibold tracking-[0.1em] text-[#E6EFEF] uppercase">
            Search The Catalog
          </h2>
          <p className="mt-2 max-w-sm text-xs text-[#8FA5A6]">
            Search the catalog by film title using the search bar above.
          </p>
        </div>
      )}
    </div>
  )
}

export default function SearchPage({ searchParams }: SearchPageProps) {
  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center gap-4">
        <h1 className="font-display shrink-0 text-xl font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
          Search
        </h1>
        <div className="h-px flex-1 bg-[#223638]" />
      </div>

      <Suspense fallback={<SearchGridSkeleton />}>
        <SearchContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
