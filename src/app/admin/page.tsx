import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  CheckCircleIcon,
  HeartIcon,
  ShieldCheckIcon,
  UsersIcon,
} from '@heroicons/react/24/outline'
import { FilmIcon, StarIcon } from '@heroicons/react/24/solid'
import {
  HeroManager,
  type CurrentFeaturedHero,
} from '@/components/admin/HeroManager'
import {
  UsersTable,
  type AdminUserRow,
} from '@/components/admin/UsersTable'
import { createClient } from '@/lib/supabase/server'
import { getMovieDetails } from '@/lib/tmdb'

function AdminSkeleton() {
  return (
    <div className="space-y-8 pb-12" aria-busy="true">
      <div className="h-10 w-64 animate-pulse rounded bg-[#142123]" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl border border-[#223638] bg-[#142123]/60"
          />
        ))}
      </div>
      <div className="h-52 w-full animate-pulse rounded-xl border border-[#223638] bg-[#142123]/60" />
    </div>
  )
}

async function AdminContent() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?next=/admin')
  }

  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (currentProfile?.role !== 'admin') {
    redirect('/')
  }

  const [{ data: profilesData }, { data: moviesData }, { data: overrideData }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('user_movies')
        .select('user_id, tmdb_id, status, liked'),
      supabase
        .from('featured_override')
        .select('tmdb_id')
        .eq('id', 1)
        .maybeSingle(),
    ])

  const profiles = profilesData ?? []
  const trackedRows = moviesData ?? []

  const totalWatched = trackedRows.filter((r) => r.status === 'watched').length
  const totalLiked = trackedRows.filter((r) => r.liked).length

  const watchedByUser = new Map<string, number>()
  const likedByUser = new Map<string, number>()
  const movieCounts = new Map<number, { count: number; likes: number }>()

  for (const row of trackedRows) {
    if (row.status === 'watched') {
      watchedByUser.set(row.user_id, (watchedByUser.get(row.user_id) ?? 0) + 1)
    }
    if (row.liked) {
      likedByUser.set(row.user_id, (likedByUser.get(row.user_id) ?? 0) + 1)
    }
    const existing = movieCounts.get(row.tmdb_id) ?? { count: 0, likes: 0 }
    existing.count += 1
    if (row.liked) existing.likes += 1
    movieCounts.set(row.tmdb_id, existing)
  }

  const userRows: AdminUserRow[] = profiles.map((p) => ({
    id: p.id,
    username: p.username?.trim() || 'Curator',
    role: p.role,
    watchedCount: watchedByUser.get(p.id) ?? 0,
    likedCount: likedByUser.get(p.id) ?? 0,
    createdAt: p.created_at,
  }))

  const topMovieEntries = Array.from(movieCounts.entries())
    .sort((a, b) => b[1].count - a[1].count || b[1].likes - a[1].likes)
    .slice(0, 5)

  const [overrideDetails, topMovieDetails] = await Promise.all([
    overrideData?.tmdb_id
      ? getMovieDetails(String(overrideData.tmdb_id))
      : Promise.resolve(null),
    Promise.all(
      topMovieEntries.map(([tmdbId]) => getMovieDetails(String(tmdbId)))
    ),
  ])

  const currentHero: CurrentFeaturedHero | null = overrideDetails
    ? {
        id: overrideDetails.id,
        title: overrideDetails.title,
        year: overrideDetails.releaseYear,
        rating: overrideDetails.rating.toFixed(1),
        posterUrl: overrideDetails.posterUrl,
      }
    : null

  return (
    <div className="space-y-9 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheckIcon className="h-6 w-6 text-[#2EE59D]" />
          <h1 className="font-display text-2xl font-semibold tracking-[0.12em] text-[#E6EFEF] uppercase">
            Admin Console
          </h1>
        </div>
        <Link
          href="/"
          className="rounded-lg border border-[#223638] bg-[#142123] px-3.5 py-1.5 text-xs font-medium tracking-[0.1em] text-[#8FA5A6] uppercase transition-colors hover:border-[#2EE59D] hover:text-[#2EE59D]"
        >
          View Site
        </Link>
      </div>

      {/* Overview Stats */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-[#223638] bg-[#142123]/80 p-5">
          <div className="flex items-center justify-between text-[#8FA5A6]">
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase">
              Total Users
            </span>
            <UsersIcon className="h-4 w-4 text-[#2EE59D]" />
          </div>
          <p className="font-display mt-3 text-3xl font-semibold text-[#E6EFEF] tabular-nums">
            {profiles.length}
          </p>
        </div>

        <div className="rounded-xl border border-[#223638] bg-[#142123]/80 p-5">
          <div className="flex items-center justify-between text-[#8FA5A6]">
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase">
              Films Watched
            </span>
            <CheckCircleIcon className="h-4 w-4 text-[#2EE59D]" />
          </div>
          <p className="font-display mt-3 text-3xl font-semibold text-[#E6EFEF] tabular-nums">
            {totalWatched}
          </p>
        </div>

        <div className="rounded-xl border border-[#223638] bg-[#142123]/80 p-5">
          <div className="flex items-center justify-between text-[#8FA5A6]">
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase">
              Films Liked
            </span>
            <HeartIcon className="h-4 w-4 text-[#2EE59D]" />
          </div>
          <p className="font-display mt-3 text-3xl font-semibold text-[#E6EFEF] tabular-nums">
            {totalLiked}
          </p>
        </div>

        <div className="rounded-xl border border-[#223638] bg-[#142123]/80 p-5">
          <div className="flex items-center justify-between text-[#8FA5A6]">
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase">
              Tracked Titles
            </span>
            <FilmIcon className="h-4 w-4 text-[#F5B942]" />
          </div>
          <p className="font-display mt-3 text-3xl font-semibold text-[#E6EFEF] tabular-nums">
            {movieCounts.size}
          </p>
        </div>
      </section>

      {/* Hero Manager */}
      <section className="space-y-4">
        <div className="flex items-center gap-4">
          <h2 className="font-display shrink-0 text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
            Hero Manager
          </h2>
          <div className="h-px flex-1 bg-[#223638]" />
        </div>
        <HeroManager currentHero={currentHero} />
      </section>

      {/* Top Tracked Films */}
      <section className="space-y-4">
        <div className="flex items-center gap-4">
          <h2 className="font-display shrink-0 text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
            Top Tracked Films
          </h2>
          <div className="h-px flex-1 bg-[#223638]" />
        </div>

        {topMovieEntries.length === 0 ? (
          <div className="rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-10 text-center text-xs text-[#8FA5A6]">
            No films have been tracked yet.
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {topMovieEntries.map(([tmdbId, stats], idx) => {
              const details = topMovieDetails[idx]
              return (
                <Link
                  key={tmdbId}
                  href={`/movie/${tmdbId}`}
                  className="group flex items-center gap-3 rounded-xl border border-[#223638] bg-[#142123]/80 p-3 transition-colors hover:border-[#2EE59D]"
                >
                  <div className="h-16 w-11 shrink-0 overflow-hidden rounded border border-[#223638] bg-[#0D1617]">
                    {details?.posterUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={details.posterUrl}
                        alt={details.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <FilmIcon className="h-4 w-4 text-[#223638]" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#E6EFEF] group-hover:text-[#2EE59D]">
                      {details?.title ?? `TMDB #${tmdbId}`}
                    </p>
                    <p className="mt-1 text-[10px] text-[#8FA5A6]">
                      {stats.count} tracked • {stats.likes} liked
                    </p>
                    {details && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-[#E6EFEF]">
                        <StarIcon className="h-3 w-3 text-[#F5B942]" />
                        {details.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* Users Table */}
      <section className="space-y-4">
        <div className="flex items-center gap-4">
          <h2 className="font-display shrink-0 text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
            Users ({userRows.length})
          </h2>
          <div className="h-px flex-1 bg-[#223638]" />
        </div>
        <UsersTable users={userRows} currentUserId={user.id} />
      </section>
    </div>
  )
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminContent />
    </Suspense>
  )
}
