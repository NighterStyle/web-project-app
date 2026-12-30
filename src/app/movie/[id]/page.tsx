import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import {
  ArrowLeftIcon,
  ClockIcon,
  CalendarIcon,
  ChatBubbleLeftIcon,
  UserIcon,
} from '@heroicons/react/24/outline'
import { StarIcon, FilmIcon } from '@heroicons/react/24/solid'
import { getMovieDetails } from '@/lib/tmdb'
import { getMovieReviews } from '@/lib/reviews'
import { createClient } from '@/lib/supabase/server'
import { MovieActions } from '@/components/MovieActions'
import { MovieReviews } from '@/components/MovieReviews'
import { Badge } from '@/components/ui/Badge'

interface MoviePageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ from?: string; q?: string }>
}

const BACK_LINKS: Record<string, { href: string; label: string }> = {
  library: { href: '/library', label: 'BACK TO LIBRARY' },
  watchlist: { href: '/watchlist', label: 'BACK TO WATCHLIST' },
  discover: { href: '/discover', label: 'BACK TO DISCOVER' },
}

const DEFAULT_BACK_LINK = { href: '/', label: 'BACK TO DASHBOARD' }

function formatRuntime(minutes: number | null): string | null {
  if (!minutes) return null
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
}

function MovieDetailSkeleton() {
  return (
    <div className="space-y-8 pb-12" aria-busy="true">
      <div className="h-[340px] w-full animate-pulse rounded-xl border border-[#223638] bg-[#142123]/60" />
      <div className="grid gap-6 md:grid-cols-[260px_1fr]">
        <div className="aspect-[2/3] animate-pulse rounded-xl border border-[#223638] bg-[#142123]/70" />
        <div className="space-y-4">
          <div className="h-10 w-2/3 animate-pulse rounded bg-[#142123]" />
          <div className="h-24 w-full animate-pulse rounded bg-[#142123]/70" />
        </div>
      </div>
    </div>
  )
}

async function MovieDetailContent({ params, searchParams }: MoviePageProps) {
  await connection()
  const [{ id }, query] = await Promise.all([params, searchParams])
  const movie = await getMovieDetails(id)

  if (!movie) {
    notFound()
  }

  const from = typeof query.from === 'string' ? query.from : ''
  const searchQuery = typeof query.q === 'string' ? query.q.trim() : ''
  const backLink =
    from === 'search'
      ? {
          href: searchQuery
            ? `/search?q=${encodeURIComponent(searchQuery)}`
            : '/search',
          label: 'BACK TO SEARCH',
        }
      : Object.prototype.hasOwnProperty.call(BACK_LINKS, from)
        ? BACK_LINKS[from]
        : DEFAULT_BACK_LINK

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [initialRecord, reviews] = await Promise.all([
    user
      ? supabase
          .from('user_movies')
          .select('*')
          .eq('user_id', user.id)
          .eq('tmdb_id', movie.id)
          .maybeSingle()
          .then(({ data }) => data)
      : Promise.resolve(null),
    getMovieReviews(movie.id),
  ])

  const runtimeLabel = formatRuntime(movie.runtime)

  return (
    <div className="space-y-10 pb-12">
      <div>
        <Link
          href={backLink.href}
          className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.12em] text-[#8FA5A6] uppercase transition-colors hover:text-[#2EE59D]"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          <span>{backLink.label}</span>
        </Link>
      </div>

      {/* Hero Backdrop & Metadata */}
      <section className="relative overflow-hidden rounded-xl border border-[#223638] bg-[#142123]">
        <div className="pointer-events-none absolute inset-0">
          {movie.backdropUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={movie.backdropUrl}
              alt=""
              className="h-full w-full object-cover opacity-35"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(circle_at_75%_20%,rgba(46,229,157,0.16),transparent_60%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1617] via-[#0D1617]/80 to-[#0D1617]/55" />
        </div>

        <div className="relative z-10 grid gap-7 p-6 sm:p-8 md:grid-cols-[240px_1fr] lg:p-10">
          {/* Poster */}
          <div className="mx-auto w-[200px] overflow-hidden rounded-lg border border-[#223638] bg-[#0D1617] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.9)] md:mx-0 md:w-full">
            <div className="aspect-[2/3]">
              {movie.posterUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#0D1617]">
                  <FilmIcon className="h-12 w-12 text-[#223638]" />
                </div>
              )}
            </div>
          </div>

          {/* Info & Actions */}
          <div className="flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {movie.genres.map((genre) => (
                  <Badge key={genre} variant="slate">
                    {genre}
                  </Badge>
                ))}
              </div>

              <div>
                <h1 className="font-display text-3xl font-semibold tracking-[0.06em] text-[#E6EFEF] sm:text-4xl lg:text-[2.65rem] lg:leading-tight">
                  {movie.title}
                </h1>
                {movie.tagline && (
                  <p className="mt-2 text-sm italic text-[#8FA5A6]">
                    &ldquo;{movie.tagline}&rdquo;
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#8FA5A6]">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#223638] bg-[#0D1617]/80 px-2.5 py-1 font-medium text-[#E6EFEF]">
                  <StarIcon className="h-3.5 w-3.5 text-[#F5B942]" />
                  <span>{movie.rating.toFixed(1)}</span>
                  <span className="text-[#8FA5A6]">/ 10</span>
                  <span className="text-[10px] tracking-[0.06em] text-[#8FA5A6] uppercase">
                    TMDB
                  </span>
                </span>
                {movie.releaseYear && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarIcon className="h-3.5 w-3.5" />
                    <span>{movie.releaseYear}</span>
                  </span>
                )}
                {runtimeLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <ClockIcon className="h-3.5 w-3.5" />
                    <span>{runtimeLabel}</span>
                  </span>
                )}
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1.5 text-[#8FA5A6] transition-colors hover:text-[#2EE59D]"
                >
                  <ChatBubbleLeftIcon className="h-3.5 w-3.5" />
                  <span>
                    {reviews.length > 0
                      ? `${reviews.length} ${reviews.length === 1 ? 'Review' : 'Reviews'}`
                      : 'Write a review'}
                  </span>
                </a>
              </div>

              <p className="max-w-3xl text-sm leading-relaxed text-[#C9D6D7]">
                {movie.overview}
              </p>
            </div>

            <MovieActions
              tmdbId={movie.id}
              isAuthenticated={Boolean(user)}
              initialRecord={initialRecord}
            />
          </div>
        </div>
      </section>

      {/* Trailer */}
      {movie.trailerKey && (
        <section className="space-y-4">
          <div className="flex items-center gap-4">
            <h2 className="font-display shrink-0 text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
              Official Trailer
            </h2>
            <div className="h-px flex-1 bg-[#223638]" />
          </div>
          <div className="overflow-hidden rounded-xl border border-[#223638] bg-[#0D1617]">
            <div className="aspect-video w-full">
              <iframe
                src={`https://www.youtube.com/embed/${movie.trailerKey}`}
                title={`${movie.title} trailer`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </section>
      )}

      {/* Top Cast */}
      {movie.cast.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-4">
            <h2 className="font-display shrink-0 text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
              Top Cast
            </h2>
            <div className="h-px flex-1 bg-[#223638]" />
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-8">
            {movie.cast.map((member) => (
              <div
                key={member.id}
                className="overflow-hidden rounded-lg border border-[#223638] bg-[#142123]/80"
              >
                <div className="aspect-[2/3] bg-[#0D1617]">
                  {member.profileUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={member.profileUrl}
                      alt={member.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <UserIcon className="h-8 w-8 text-[#223638]" />
                    </div>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="truncate text-xs font-medium text-[#E6EFEF]">
                    {member.name}
                  </p>
                  {member.character && (
                    <p className="truncate text-[10px] text-[#8FA5A6]">
                      {member.character}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reviews */}
      <section id="reviews" className="scroll-mt-24">
        <MovieReviews
          tmdbId={movie.id}
          isAuthenticated={Boolean(user)}
          currentUserId={user?.id ?? null}
          initialUserRating={initialRecord?.user_rating ?? null}
          initialReviews={reviews}
        />
      </section>
    </div>
  )
}

export default function MoviePage({ params, searchParams }: MoviePageProps) {
  return (
    <Suspense fallback={<MovieDetailSkeleton />}>
      <MovieDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  )
}
