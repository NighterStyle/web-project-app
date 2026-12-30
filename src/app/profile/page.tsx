import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import {
  ArrowRightStartOnRectangleIcon,
  BookmarkIcon,
  CheckCircleIcon,
  HeartIcon,
  PencilSquareIcon,
  ShieldCheckIcon,
  StarIcon,
} from '@heroicons/react/24/outline'
import { UserIcon } from '@heroicons/react/24/solid'
import { signOut } from '@/app/actions/auth'
import { MovieCard } from '@/components/MovieCard'
import { Badge } from '@/components/ui/Badge'
import { FILMS_PER_LEVEL, computeProgression } from '@/lib/progression'
import { createClient } from '@/lib/supabase/server'
import { getMovieDetails } from '@/lib/tmdb'
import type { Movie, TrackingStatus } from '@/types/movie'
import type { UserMovieStatus } from '@/types/database'

function mapCardStatus(status: UserMovieStatus): TrackingStatus {
  if (status === 'watched') return 'WATCHED'
  if (status === 'watching') return 'WATCHING'
  return 'QUEUED'
}

function ProfileSkeleton() {
  return (
    <div className="space-y-8 pb-12" aria-busy="true">
      <div className="h-44 w-full animate-pulse rounded-xl border border-[#223638] bg-[#142123]/70" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl border border-[#223638] bg-[#142123]/60"
          />
        ))}
      </div>
      <div className="h-40 w-full animate-pulse rounded-xl border border-[#223638] bg-[#142123]/60" />
    </div>
  )
}

async function ProfileContent() {
  await connection()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?next=/profile')
  }

  const [{ data: profile }, { data: rows }] = await Promise.all([
    supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle(),
    supabase
      .from('user_movies')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false }),
  ])

  const allRows = rows ?? []
  const watchedRows = allRows.filter((r) => r.status === 'watched')
  const likedRows = allRows.filter((r) => r.liked)
  const watchlistRows = allRows.filter(
    (r) => r.status === 'watchlist' || r.status === 'watching'
  )

  const ratedRows = allRows.filter(
    (r): r is typeof r & { user_rating: number } =>
      typeof r.user_rating === 'number' && r.user_rating > 0
  )
  const avgRating =
    ratedRows.length > 0
      ? (
          ratedRows.reduce((sum, r) => sum + r.user_rating, 0) /
          ratedRows.length
        ).toFixed(1)
      : '—'

  const progression = computeProgression(watchedRows.length)
  const displayName =
    profile?.username?.trim() || user.email?.split('@')[0] || 'Curator'

  // Hydrate up to 24 recent watched/liked films once for both Top Genres and Recently Liked
  const targetIds = Array.from(
    new Set([
      ...likedRows.slice(0, 6).map((r) => r.tmdb_id),
      ...watchedRows.slice(0, 18).map((r) => r.tmdb_id),
    ])
  )

  const detailsList = await Promise.all(
    targetIds.map((tmdbId) => getMovieDetails(String(tmdbId)))
  )
  const detailsById = new Map(
    detailsList
      .filter((d): d is NonNullable<typeof d> => d !== null)
      .map((d) => [d.id, d])
  )

  const genreCounts = new Map<string, number>()
  const genreSourceIds = new Set([
    ...watchedRows.slice(0, 18).map((r) => r.tmdb_id),
    ...likedRows.slice(0, 6).map((r) => r.tmdb_id),
  ])

  for (const tmdbId of genreSourceIds) {
    const details = detailsById.get(tmdbId)
    if (!details) continue
    for (const genre of details.genres) {
      genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1)
    }
  }

  const topGenres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
  const maxGenreCount = topGenres[0]?.[1] ?? 1

  const recentlyLikedMovies: Movie[] = likedRows
    .slice(0, 6)
    .map((row): Movie | null => {
      const details = detailsById.get(row.tmdb_id)
      if (!details) return null
      return {
        id: String(details.id),
        user_id: row.user_id,
        title: details.title,
        genre: details.genres[0] ?? 'Other',
        release_year: details.releaseYear,
        watched: row.status === 'watched',
        status: mapCardStatus(row.status),
        userStatus: row.status,
        liked: row.liked,
        rating: details.rating,
        review: details.overview,
        poster_url: details.posterUrl,
        progress: row.status === 'watched' ? 100 : 0,
        created_at: row.updated_at,
      }
    })
    .filter((m): m is Movie => m !== null)

  return (
    <div className="space-y-8 pb-12">
      {/* Header Card */}
      <section className="relative overflow-hidden rounded-xl border border-[#223638] bg-[#142123]/90 p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-12 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(46,229,157,0.16)_0%,transparent_70%)] blur-2xl"
        />

        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <div className="relative shrink-0 pb-2">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#2EE59D]/75 bg-[#0D1617] shadow-[0_0_24px_-6px_rgba(46,229,157,0.55)]">
                {profile?.avatar_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-9 w-9 text-[#E6EFEF]/90" />
                )}
              </div>
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#2EE59D]/50 bg-[#0D1617] px-2.5 py-0.5 text-[10px] font-semibold leading-none tracking-[0.1em] text-[#2EE59D]">
                LVL {progression.level}
              </span>
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display truncate text-2xl font-semibold tracking-[0.08em] text-[#E6EFEF] sm:text-3xl">
                  {displayName}
                </h1>
                <Badge variant="emerald">{progression.rank}</Badge>
                {profile?.role === 'admin' && (
                  <Badge variant="gold">Admin</Badge>
                )}
              </div>
              {user.email && (
                <p className="truncate text-xs text-[#8FA5A6]">{user.email}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/profile/edit"
              className="inline-flex items-center gap-2 rounded-lg border border-[#2EE59D]/55 bg-[#1E8A63]/25 px-4 py-2 text-xs font-medium tracking-[0.1em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/45 hover:text-white hover:shadow-[0_0_18px_-5px_rgba(46,229,157,0.45)]"
            >
              <PencilSquareIcon className="h-4 w-4 text-[#2EE59D]" />
              <span>Edit Profile</span>
            </Link>

            {profile?.role === 'admin' && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-lg border border-[#2EE59D]/55 bg-[#1E8A63]/25 px-4 py-2 text-xs font-medium tracking-[0.1em] text-[#2EE59D] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/45 hover:text-white"
              >
                <ShieldCheckIcon className="h-4 w-4" />
                <span>Admin</span>
              </Link>
            )}

            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg border border-[#223638] bg-[#0D1617]/80 px-4 py-2 text-xs font-medium tracking-[0.1em] text-[#8FA5A6] uppercase transition-colors hover:border-red-500/40 hover:text-red-300"
              >
                <ArrowRightStartOnRectangleIcon className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </form>
          </div>
        </div>

        {/* XP Progression Bar */}
        <div className="relative z-10 mt-6 space-y-2 border-t border-[#223638]/80 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium tracking-[0.08em] text-[#E6EFEF] uppercase">
              Level {progression.level} → Level {progression.nextLevel}
            </span>
            <span className="text-[#8FA5A6] tabular-nums">
              {progression.watchedInLevel} / {FILMS_PER_LEVEL} films (
              {progression.remainingForNext} more to level up)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0D1617] ring-1 ring-[#223638]">
            <div
              className="h-full rounded-full bg-[#2EE59D] shadow-[0_0_12px_rgba(46,229,157,0.6)] transition-all duration-500"
              style={{ width: `${progression.progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Stats Row */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-[#223638] bg-[#142123]/80 p-5">
          <div className="flex items-center justify-between text-[#8FA5A6]">
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase">
              Watched
            </span>
            <CheckCircleIcon className="h-4 w-4 text-[#2EE59D]" />
          </div>
          <p className="font-display mt-3 text-3xl font-semibold text-[#E6EFEF] tabular-nums">
            {watchedRows.length}
          </p>
        </div>

        <div className="rounded-xl border border-[#223638] bg-[#142123]/80 p-5">
          <div className="flex items-center justify-between text-[#8FA5A6]">
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase">
              Liked
            </span>
            <HeartIcon className="h-4 w-4 text-[#2EE59D]" />
          </div>
          <p className="font-display mt-3 text-3xl font-semibold text-[#E6EFEF] tabular-nums">
            {likedRows.length}
          </p>
        </div>

        <div className="rounded-xl border border-[#223638] bg-[#142123]/80 p-5">
          <div className="flex items-center justify-between text-[#8FA5A6]">
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase">
              Watchlist
            </span>
            <BookmarkIcon className="h-4 w-4 text-[#2EE59D]" />
          </div>
          <p className="font-display mt-3 text-3xl font-semibold text-[#E6EFEF] tabular-nums">
            {watchlistRows.length}
          </p>
        </div>

        <div className="rounded-xl border border-[#223638] bg-[#142123]/80 p-5">
          <div className="flex items-center justify-between text-[#8FA5A6]">
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase">
              Avg Rating
            </span>
            <StarIcon className="h-4 w-4 text-[#F5B942]" />
          </div>
          <p className="font-display mt-3 text-3xl font-semibold text-[#E6EFEF] tabular-nums">
            {avgRating}
            {ratedRows.length > 0 && (
              <span className="text-base text-[#8FA5A6]"> / 5</span>
            )}
          </p>
        </div>
      </section>

      {/* Top Genres */}
      <section className="space-y-4">
        <div className="flex items-center gap-4">
          <h2 className="font-display shrink-0 text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
            Top Genres
          </h2>
          <div className="h-px flex-1 bg-[#223638]" />
        </div>

        {topGenres.length === 0 ? (
          <div className="rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-10 text-center text-xs text-[#8FA5A6]">
            Watch or like a few films to unlock your genre breakdown.
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-[#223638] bg-[#142123]/80 p-5">
            {topGenres.map(([genre, count]) => {
              const widthPct = Math.round((count / maxGenreCount) * 100)
              return (
                <div key={genre} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#E6EFEF]">{genre}</span>
                    <span className="text-[#8FA5A6] tabular-nums">
                      {count} {count === 1 ? 'film' : 'films'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0D1617]">
                    <div
                      className="h-full rounded-full bg-[#2EE59D]/85"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Recently Liked */}
      <section className="space-y-4">
        <div className="flex items-center gap-4">
          <h2 className="font-display shrink-0 text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
            Recently Liked
          </h2>
          <div className="h-px flex-1 bg-[#223638]" />
        </div>

        {recentlyLikedMovies.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-14 text-center">
            <HeartIcon className="h-8 w-8 text-[#2EE59D]/50" />
            <p className="mt-3 text-xs text-[#8FA5A6]">
              You haven&apos;t liked any films yet.
            </p>
            <Link
              href="/discover"
              className="mt-5 inline-flex items-center rounded-lg border border-[#2EE59D]/60 bg-[#1E8A63]/35 px-4 py-2 text-xs font-semibold tracking-[0.12em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/60"
            >
              Discover Films
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {recentlyLikedMovies.map((movie, idx) => (
              <MovieCard key={movie.id} movie={movie} toneIndex={idx} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  )
}
