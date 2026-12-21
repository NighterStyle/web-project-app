import { Suspense } from 'react'
import { FilmIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { DiscoverControls } from '@/components/DiscoverControls'
import { MovieCard } from '@/components/MovieCard'
import {
  TasteEngineLoader,
  TasteEngineReveal,
} from '@/components/TasteEngineReveal'
import { Badge } from '@/components/ui/Badge'
import { getPersonalizedRecommendations } from '@/lib/recommendations'
import {
  TMDB_GENRES,
  discoverTmdbMovies,
  searchTmdbMovies,
  type DiscoverParams,
} from '@/lib/tmdb'
import { applyUserTrackingToMovies } from '@/lib/user-movies'

interface DiscoverPageProps {
  searchParams: Promise<{
    q?: string
    genre?: string
    year?: string
    sort?: string
  }>
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="aspect-[2/3] animate-pulse rounded-lg border border-[#223638] bg-[#142123]/60"
        />
      ))}
    </div>
  )
}

function parseSort(
  raw: string | undefined
): NonNullable<DiscoverParams['sortBy']> {
  if (raw === 'vote_average.desc') return 'vote_average.desc'
  if (raw === 'primary_release_date.desc') return 'primary_release_date.desc'
  return 'popularity.desc'
}

async function UnfilteredDiscoverSections() {
  const [personalized, rawCatalog] = await Promise.all([
    getPersonalizedRecommendations(18),
    discoverTmdbMovies({ limit: 20 }),
  ])

  const hydrated = await applyUserTrackingToMovies([
    ...personalized.movies,
    ...rawCatalog,
  ])
  const recommendedMovies = hydrated.slice(0, personalized.movies.length)
  const catalogMovies = hydrated.slice(personalized.movies.length)

  const tastePills = [
    ...personalized.topGenres.map((label) => ({ key: `g:${label}`, label })),
    ...personalized.topKeywords.map((label) => ({ key: `k:${label}`, label })),
  ]

  return (
    <TasteEngineReveal>
      <div className="space-y-9">
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <SparklesIcon className="h-4 w-4 shrink-0 text-[#2EE59D]" />
            <h2 className="font-display shrink-0 text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase sm:text-[15px]">
              Picked For Your Taste
            </h2>
            <div className="h-px flex-1 bg-[#223638]" />
          </div>

          {personalized.isPersonalized && tastePills.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {tastePills.map((pill) => (
                <Badge
                  key={pill.key}
                  variant="emerald"
                  className="rounded-full px-2.5 py-0.5 text-[10px] tracking-[0.08em]"
                >
                  {pill.label}
                </Badge>
              ))}
            </div>
          ) : !personalized.isPersonalized ? (
            <p className="text-xs text-[#8FA5A6]">
              Like or rate a few films to tailor these picks.
            </p>
          ) : null}

          {recommendedMovies.length === 0 ? (
            <div className="rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-12 text-center text-xs text-[#8FA5A6]">
              No recommendations available right now. Check back soon.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {recommendedMovies.map((movie, idx) => (
                <MovieCard key={movie.id} movie={movie} toneIndex={idx} />
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-4">
            <h2 className="font-display shrink-0 text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase sm:text-[15px]">
              Browse Catalog
            </h2>
            <div className="h-px flex-1 bg-[#223638]" />
          </div>

          {catalogMovies.length === 0 ? (
            <div className="rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-12 text-center text-xs text-[#8FA5A6]">
              No catalog films available right now.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {catalogMovies.map((movie, idx) => (
                <MovieCard key={movie.id} movie={movie} toneIndex={idx} />
              ))}
            </div>
          )}
        </section>
      </div>
    </TasteEngineReveal>
  )
}

async function FilteredCatalogGrid({
  q,
  genre,
  year,
  sort,
}: {
  q: string
  genre: string
  year: string
  sort: NonNullable<DiscoverParams['sortBy']>
}) {
  const rawMovies = q
    ? await searchTmdbMovies(q)
    : await discoverTmdbMovies({
        genreId: genre || undefined,
        year: year || undefined,
        sortBy: sort,
        limit: 20,
      })

  const movies = await applyUserTrackingToMovies(rawMovies)

  return (
    <div className="space-y-4">
      {q && (
        <p className="text-xs text-[#8FA5A6]">
          Showing results for{' '}
          <span className="font-medium text-[#2EE59D]">&ldquo;{q}&rdquo;</span>{' '}
          ({movies.length})
        </p>
      )}

      {movies.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-20 text-center">
          <FilmIcon className="h-10 w-10 text-[#2EE59D]/50" />
          <h2 className="font-display mt-4 text-lg font-semibold tracking-[0.1em] text-[#E6EFEF] uppercase">
            No Films Found
          </h2>
          <p className="mt-2 max-w-sm text-xs text-[#8FA5A6]">
            Try adjusting your search query or clearing the genre and year filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {movies.map((movie, idx) => (
            <MovieCard key={movie.id} movie={movie} toneIndex={idx} />
          ))}
        </div>
      )}
    </div>
  )
}

async function DiscoverContent({ searchParams }: DiscoverPageProps) {
  const params = await searchParams
  const q = typeof params.q === 'string' ? params.q.trim() : ''
  const genre = typeof params.genre === 'string' ? params.genre : ''
  const year = typeof params.year === 'string' ? params.year : ''
  const sort = parseSort(params.sort)

  const hasActiveFilters = Boolean(
    q || genre || year || sort !== 'popularity.desc'
  )

  return (
    <div className="space-y-8">
      <DiscoverControls
        genres={TMDB_GENRES}
        initialQuery={q}
        initialGenre={genre}
        initialYear={year}
        initialSort={sort}
      />

      {hasActiveFilters ? (
        <Suspense fallback={<GridSkeleton />}>
          <FilteredCatalogGrid q={q} genre={genre} year={year} sort={sort} />
        </Suspense>
      ) : (
        <Suspense fallback={<TasteEngineLoader />}>
          <UnfilteredDiscoverSections />
        </Suspense>
      )}
    </div>
  )
}

export default function DiscoverPage({ searchParams }: DiscoverPageProps) {
  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center gap-4">
        <h1 className="font-display shrink-0 text-xl font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
          Discover
        </h1>
        <div className="h-px flex-1 bg-[#223638]" />
      </div>

      <Suspense
        fallback={
          <div className="min-h-[60vh] w-full animate-pulse rounded-xl border border-[#223638] bg-[#0D1617]/60" />
        }
      >
        <DiscoverContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
