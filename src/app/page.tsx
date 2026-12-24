import { Suspense } from 'react'
import Link from 'next/link'
import { connection } from 'next/server'
import { ArrowRightIcon, BookmarkIcon } from '@heroicons/react/24/outline'
import { HeroBanner } from '@/components/HeroBanner'
import { MovieCard } from '@/components/MovieCard'
import { MovieRow } from '@/components/MovieRow'
import { Badge } from '@/components/ui/Badge'
import { CURRENTLY_TRACKING_MOVIES } from '@/lib/mock-movies'
import { getFeaturedHeroOverride } from '@/lib/recommendations'
import { getTrendingMovies, isTmdbConfigured } from '@/lib/tmdb'
import {
  applyUserTrackingToMovies,
  getUserCollectionMovies,
} from '@/lib/user-movies'

function DashboardSkeleton() {
  return (
    <div className="space-y-9 pb-8" aria-busy="true">
      <div className="mx-auto h-[350px] w-full max-w-[1120px] animate-pulse rounded-xl border border-[#223638] bg-[#142123]/70" />
      <div className="space-y-3">
        <div className="h-5 w-48 animate-pulse rounded bg-[#142123]" />
        <div className="flex gap-3.5 overflow-hidden py-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] w-[168px] shrink-0 animate-pulse rounded-lg border border-[#223638] bg-[#142123]/60"
            />
          ))}
        </div>
      </div>
    </div>
  )
}

async function DashboardContent() {
  await connection()
  const hasTmdb = isTmdbConfigured()
  const [heroOverride, trending, watchlist] = await Promise.all([
    hasTmdb ? getFeaturedHeroOverride() : Promise.resolve(null),
    hasTmdb
      ? getTrendingMovies(12)
      : Promise.resolve({ hero: null, movies: [] }),
    getUserCollectionMovies(['watchlist']),
  ])

  const hero = heroOverride ?? trending.hero
  const rawTracking =
    trending.movies.length > 0 ? trending.movies : CURRENTLY_TRACKING_MOVIES
  const trackingMovies = await applyUserTrackingToMovies(rawTracking)
  const watchlistPreview = watchlist.items.slice(0, 6)

  return (
    <div className="space-y-9 pb-8">
      <HeroBanner
        titleLine1={hero?.titleLine1 ?? 'THE THIRD'}
        titleLine2={hero?.titleLine2 ?? 'ECLIPSE'}
        rating={hero?.rating ?? '9.4'}
        ratingMax="10"
        genres={
          hero?.genres.length ? hero.genres : ['NOIR', 'OCCULT', 'SCI-FI']
        }
        ctaLabel="TRACK FILM"
        ctaHref={hero ? `/movie/${hero.id}` : '/movie/eclipse'}
        imageUrl={hero?.backdropUrl ?? null}
      />

      <MovieRow
        title={
          hasTmdb && trending.movies.length > 0
            ? 'TRENDING NOW'
            : 'CURRENTLY TRACKING'
        }
        movies={trackingMovies}
        highlightFirst
      />

      {/* Minimalist My Watchlist Preview */}
      <section className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex shrink-0 items-center gap-2.5">
            <h2 className="font-display text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase sm:text-[15px]">
              My Watchlist
            </h2>
            {watchlist.isAuthenticated && watchlist.items.length > 0 && (
              <Badge variant="emerald" className="tabular-nums">
                {watchlist.items.length}
              </Badge>
            )}
          </div>
          <div className="h-px flex-1 bg-[#223638]" />
          <Link
            href="/watchlist"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium tracking-[0.08em] text-[#8FA5A6] transition-colors hover:text-[#2EE59D]"
          >
            <span>Full Watchlist</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>

        {!watchlist.isAuthenticated ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#223638] bg-[#142123]/60 px-5 py-4 text-xs text-[#8FA5A6]">
            <span>Sign in to track your watchlist and curate films.</span>
            <Link
              href="/login"
              className="font-medium text-[#2EE59D] transition-colors hover:text-[#E6EFEF]"
            >
              Sign In →
            </Link>
          </div>
        ) : watchlistPreview.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#223638] bg-[#142123]/60 px-5 py-4 text-xs text-[#8FA5A6]">
            <span className="inline-flex items-center gap-2">
              <BookmarkIcon className="h-4 w-4 text-[#2EE59D]/70" />
              <span>Your watchlist is empty.</span>
            </span>
            <Link
              href="/discover"
              className="font-medium text-[#2EE59D] transition-colors hover:text-[#E6EFEF]"
            >
              Queue films to watch next →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-6">
            {watchlistPreview.map(({ movie }, idx) => (
              <MovieCard key={movie.id} movie={movie} toneIndex={idx} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  )
}
