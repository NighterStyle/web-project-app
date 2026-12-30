'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  StarIcon,
  FilmIcon,
  BookmarkIcon as BookmarkSolid,
  EyeIcon as EyeSolid,
  CheckCircleIcon as CheckCircleSolid,
  HeartIcon as HeartSolid,
} from '@heroicons/react/24/solid'
import {
  BookmarkIcon as BookmarkOutline,
  EyeIcon as EyeOutline,
  HeartIcon as HeartOutline,
  CheckCircleIcon as CheckCircleOutline,
} from '@heroicons/react/24/outline'
import {
  removeMovieTracking,
  setMovieStatus,
  toggleMovieLike,
} from '@/app/actions/movies'
import type { UserMovieStatus } from '@/types/database'
import type { Movie } from '@/types/movie'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils'

export interface MovieCardProps {
  movie: Movie
  actionMode?: 'browse' | 'watchlist'
  isActive?: boolean
  isExiting?: boolean
  toneIndex?: number
  searchQuery?: string
  className?: string
  onStatusChange?: (
    movieId: string,
    nextStatus: UserMovieStatus
  ) => Promise<{ error: string | null; authRequired?: boolean }>
}

const NOIR_BACKDROPS = [
  'from-[#1E8A63]/30 via-[#142123] to-[#091011]',
  'from-[#2EE59D]/20 via-[#111E20] to-[#080F10]',
  'from-[#F5B942]/20 via-[#182224] to-[#091011]',
  'from-[#1E8A63]/25 via-[#172426] to-[#0A1112]',
  'from-[#8FA5A6]/20 via-[#132022] to-[#080E0F]',
]

const ORIGIN_BY_PATH: Record<string, string> = {
  '/library': 'library',
  '/watchlist': 'watchlist',
  '/discover': 'discover',
  '/search': 'search',
}

function getInitialUserStatus(movie: Movie): UserMovieStatus | null {
  if (movie.userStatus !== undefined) return movie.userStatus
  if (movie.watched || movie.status === 'WATCHED') return 'watched'
  if (movie.status === 'WATCHING') return 'watching'
  return null
}

export function MovieCard({
  movie,
  actionMode = 'browse',
  isActive = false,
  isExiting = false,
  toneIndex = 0,
  searchQuery,
  className,
  onStatusChange,
}: MovieCardProps) {
  const pathname = usePathname()
  const router = useRouter()
  const fromParam = Object.prototype.hasOwnProperty.call(ORIGIN_BY_PATH, pathname)
    ? ORIGIN_BY_PATH[pathname]
    : undefined
  const trimmedSearchQuery = searchQuery?.trim() ?? ''
  const movieHref = !fromParam
    ? `/movie/${movie.id}`
    : fromParam === 'search' && trimmedSearchQuery
      ? `/movie/${movie.id}?from=search&q=${encodeURIComponent(trimmedSearchQuery)}`
      : `/movie/${movie.id}?from=${fromParam}`
  const [isPending, startTransition] = useTransition()
  const [localStatus, setLocalStatus] = useState<
    UserMovieStatus | null | undefined
  >(undefined)
  const [localLiked, setLocalLiked] = useState<boolean | undefined>(undefined)

  const currentStatus =
    localStatus !== undefined ? localStatus : getInitialUserStatus(movie)
  const liked = localLiked !== undefined ? localLiked : Boolean(movie.liked)

  const tmdbId = Number.parseInt(movie.id, 10)
  const hasNumericId = Number.isFinite(tmdbId) && tmdbId > 0

  const isInWatchlist = currentStatus === 'watchlist'
  const isWatching = currentStatus === 'watching'
  const isWatched = currentStatus === 'watched'

  const progressValue = isWatched
    ? 100
    : isWatching
      ? 0
      : typeof movie.progress === 'number'
        ? Math.max(0, Math.min(100, movie.progress))
        : 0
  const showBottomBar = progressValue > 0 && progressValue < 100
  const showStatusBadge = isWatched || isWatching
  const hasRating = typeof movie.rating === 'number' && movie.rating > 0
  const backdropClass = NOIR_BACKDROPS[toneIndex % NOIR_BACKDROPS.length]

  function stopEvent(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault()
    e.stopPropagation()
  }

  function handleQuickLike(e: React.MouseEvent<HTMLButtonElement>) {
    stopEvent(e)
    if (!hasNumericId) return

    const prevLiked = liked
    const nextLiked = !prevLiked
    setLocalLiked(nextLiked)
    startTransition(async () => {
      const res = await toggleMovieLike(tmdbId, nextLiked)
      if (res.authRequired) {
        setLocalLiked(prevLiked)
        router.push(`/login?next=/movie/${tmdbId}`)
        return
      }
      if (res.error) {
        setLocalLiked(prevLiked)
        return
      }
      setLocalLiked(undefined)
      router.refresh()
    })
  }

  function handleQuickWatchlist(e: React.MouseEvent<HTMLButtonElement>) {
    stopEvent(e)
    if (!hasNumericId) return

    const prevStatus = currentStatus
    const nextStatus: UserMovieStatus | null =
      prevStatus === 'watchlist' ? null : 'watchlist'
    setLocalStatus(nextStatus)
    startTransition(async () => {
      const res =
        nextStatus === null
          ? await removeMovieTracking(tmdbId)
          : await setMovieStatus(tmdbId, 'watchlist')
      if (res.authRequired) {
        setLocalStatus(prevStatus)
        router.push(`/login?next=/movie/${tmdbId}`)
        return
      }
      if (res.error) {
        setLocalStatus(prevStatus)
        return
      }
      setLocalStatus(undefined)
      router.refresh()
    })
  }

  function handleQuickSetStatus(
    e: React.MouseEvent<HTMLButtonElement>,
    targetStatus: 'watching' | 'watched'
  ) {
    stopEvent(e)
    if (!hasNumericId) return

    const prevStatus = currentStatus
    const nextStatus: UserMovieStatus =
      targetStatus === 'watching' && prevStatus === 'watching'
        ? 'watchlist'
        : targetStatus

    if (onStatusChange) {
      startTransition(async () => {
        const res = await onStatusChange(movie.id, nextStatus)
        if (res.authRequired) {
          router.push(`/login?next=/watchlist`)
        }
      })
      return
    }

    setLocalStatus(nextStatus)
    startTransition(async () => {
      const res = await setMovieStatus(tmdbId, nextStatus)
      if (res.authRequired) {
        setLocalStatus(prevStatus)
        router.push(`/login?next=/movie/${tmdbId}`)
        return
      }
      if (res.error) {
        setLocalStatus(prevStatus)
        return
      }
      setLocalStatus(undefined)
      router.refresh()
    })
  }

  return (
    <Link
      href={movieHref}
      className={cn(
        'group relative flex aspect-[2/3] w-full flex-col justify-end overflow-hidden rounded-lg border bg-[#142123] transition-all ease-out focus-visible:outline-none',
        isExiting
          ? 'pointer-events-none scale-95 opacity-0 duration-[220ms]'
          : 'scale-100 opacity-100 duration-300',
        isActive
          ? 'border-[#2EE59D] shadow-[0_0_20px_-5px_rgba(46,229,157,0.5)]'
          : actionMode === 'watchlist' && isWatching
            ? 'border-[#F5B942]/45 shadow-[0_0_18px_-5px_rgba(245,185,66,0.3)] hover:border-[#F5B942]/75 hover:shadow-[0_0_22px_-4px_rgba(245,185,66,0.45)]'
            : 'border-[#223638] hover:border-[#2EE59D] hover:shadow-[0_0_20px_-5px_rgba(46,229,157,0.45)] focus-visible:border-[#2EE59D] focus-visible:shadow-[0_0_20px_-5px_rgba(46,229,157,0.45)]',
        className
      )}
    >
      {/* Poster / Noir Placeholder */}
      <div className="absolute inset-0">
        {movie.poster_url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={movie.poster_url}
            alt={movie.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 group-focus-within:scale-105"
          />
        ) : (
          <div
            className={cn(
              'relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-b px-3 text-center',
              backdropClass
            )}
          >
            <div className="pointer-events-none absolute top-0 right-0 h-28 w-28 rounded-full bg-[#2EE59D]/10 blur-2xl" />
            <FilmIcon className="mb-2 h-8 w-8 text-[#8FA5A6]/40 transition-colors group-hover:text-[#2EE59D]/60" />
            <p className="font-display line-clamp-2 text-xs font-semibold tracking-[0.08em] text-[#E6EFEF]/85 uppercase">
              {movie.title}
            </p>
            {movie.release_year && (
              <span className="mt-1 text-[10px] tracking-[0.14em] text-[#8FA5A6]">
                {movie.release_year}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Subtle inset hairline framing */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[4] rounded-lg ring-1 ring-inset ring-[#E6EFEF]/10"
      />

      {/* Subtle bottom strip only when bottom bar or badge is visible at rest */}
      {(showBottomBar || showStatusBadge) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-14 bg-gradient-to-t from-[#0D1617]/85 via-[#0D1617]/35 to-transparent transition-opacity duration-200 group-hover:opacity-0 group-focus-within:opacity-0"
        />
      )}

      {/* Touch-only resting gradient + compact title/rating caption */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] hidden h-2/3 bg-gradient-to-t from-[#0D1617]/95 via-[#0D1617]/55 to-transparent [@media(hover:none)]:block"
      />
      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 z-[11] hidden flex-col gap-0.5 px-2.5 text-left [@media(hover:none)]:flex',
          actionMode === 'watchlist'
            ? 'pb-12'
            : showBottomBar
              ? 'pb-8'
              : 'pb-2.5'
        )}
      >
        <p className="line-clamp-1 text-xs font-semibold leading-tight text-[#E6EFEF] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
          {movie.title}
        </p>
        {hasRating && (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#E6EFEF] tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            <StarIcon className="h-3 w-3 text-[#F5B942]" />
            <span>{movie.rating!.toFixed(1)}</span>
          </span>
        )}
      </div>

      {/* Resting semantic status badge (WATCHED / WATCHING) */}
      {showStatusBadge && (
        <div
          className={cn(
            'pointer-events-none absolute bottom-2.5 left-2.5 z-[12] transition-opacity duration-200 [@media(hover:none)]:top-2 [@media(hover:none)]:bottom-auto [@media(hover:none)]:left-2',
            actionMode === 'watchlist' &&
              'group-hover:opacity-0 group-focus-within:opacity-0'
          )}
        >
          <Badge
            variant={isWatched ? 'emerald' : 'gold'}
            className={cn(
              'px-1.5 py-0.5 text-[9px] tracking-[0.1em] backdrop-blur-sm',
              isWatched
                ? 'border-[#2EE59D]/45 bg-[#0D1617]/85 text-[#2EE59D]'
                : 'border-[#F5B942]/45 bg-[#0D1617]/85 text-[#F5B942]'
            )}
          >
            {isWatched ? 'WATCHED' : 'WATCHING'}
          </Badge>
        </div>
      )}

      {/* Hover / Focus Dark Gradient Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/95 via-black/75 to-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
      />

      {/* Centered Hover / Focus Title & Rating */}
      <div
        className={cn(
          'pointer-events-none absolute inset-0 z-[15] flex flex-col items-center justify-center px-3 text-center opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100',
          actionMode === 'watchlist' && 'pb-12'
        )}
      >
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-[15px]">
          {movie.title}
        </h3>

        {hasRating && (
          <span className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-[#E6EFEF] tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            <StarIcon className="h-4 w-4 text-[#F5B942]" />
            <span>{movie.rating!.toFixed(1)}</span>
          </span>
        )}
      </div>

      {/* Watchlist Mode: Sleek Dark-Glass Side-by-Side Buttons with Center-Out Ripple */}
      {hasNumericId && actionMode === 'watchlist' && (
        <div className="absolute inset-x-0 bottom-0 z-30 p-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 sm:p-2.5 [@media(hover:none)]:opacity-100">
          <div className="mt-2 grid w-full grid-cols-2 gap-1 sm:mt-2.5 sm:gap-1.5">
            <button
              type="button"
              disabled={isPending}
              aria-pressed={isWatching}
              aria-label={isWatching ? 'Stop watching' : 'Mark as watching'}
              title={isWatching ? 'Stop watching' : 'Mark as watching'}
              onClick={(e) => handleQuickSetStatus(e, 'watching')}
              className={cn(
                'group/btn relative overflow-hidden rounded-md border bg-[#0D1617]/80 px-1 py-1.5 text-[9px] font-semibold tracking-[0.03em] uppercase whitespace-nowrap backdrop-blur-md transition-colors duration-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F5B942]/60 disabled:opacity-60 sm:px-1.5 sm:tracking-[0.05em]',
                isWatching
                  ? 'border-[#F5B942]/50 text-[#F5B942]'
                  : 'border-[#223638] text-[#E6EFEF] hover:border-[#F5B942]/45 hover:text-white'
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute top-1/2 left-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(245,185,66,0.38)_0%,rgba(245,185,66,0.14)_55%,transparent_78%)] blur-md transition-all duration-500 ease-out',
                  isWatching
                    ? 'scale-[2.4] opacity-100'
                    : 'scale-0 opacity-0 group-hover/btn:scale-[2.4] group-hover/btn:opacity-100'
                )}
              />
              <span className="relative z-10 flex items-center justify-center gap-1">
                {isWatching ? (
                  <EyeSolid className="hidden h-3 w-3 shrink-0 text-[#F5B942] sm:block" />
                ) : (
                  <EyeOutline className="hidden h-3 w-3 shrink-0 sm:block" />
                )}
                <span>Watching</span>
              </span>
            </button>

            <button
              type="button"
              disabled={isPending}
              aria-pressed={isWatched}
              aria-label={isWatched ? 'Watched' : 'Mark as watched'}
              title={isWatched ? 'Watched' : 'Mark as watched'}
              onClick={(e) => handleQuickSetStatus(e, 'watched')}
              className={cn(
                'group/btn relative overflow-hidden rounded-md border bg-[#0D1617]/80 px-1 py-1.5 text-[9px] font-semibold tracking-[0.03em] uppercase whitespace-nowrap backdrop-blur-md transition-colors duration-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2EE59D]/60 disabled:opacity-60 sm:px-1.5 sm:tracking-[0.05em]',
                isWatched
                  ? 'border-[#2EE59D]/55 text-[#E6EFEF]'
                  : 'border-[#223638] text-[#E6EFEF] hover:border-[#2EE59D]/50 hover:text-white'
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute top-1/2 left-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(46,229,157,0.42)_0%,rgba(30,138,99,0.2)_55%,transparent_78%)] blur-md transition-all duration-500 ease-out',
                  isWatched
                    ? 'scale-[2.4] opacity-100'
                    : 'scale-0 opacity-0 group-hover/btn:scale-[2.4] group-hover/btn:opacity-100'
                )}
              />
              <span className="relative z-10 flex items-center justify-center gap-1">
                {isWatched ? (
                  <CheckCircleSolid className="hidden h-3 w-3 shrink-0 text-[#2EE59D] sm:block" />
                ) : (
                  <CheckCircleOutline className="hidden h-3 w-3 shrink-0 sm:block" />
                )}
                <span>Watched</span>
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Contextual Quick Actions (Browse mode) */}
      {hasNumericId && actionMode === 'browse' && (
        <div className="absolute top-2 right-2 z-20 flex flex-col gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100">
          <button
            type="button"
            disabled={isPending}
            aria-pressed={isInWatchlist}
            aria-label={
              isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'
            }
            title={
              isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'
            }
            onClick={handleQuickWatchlist}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-full border bg-[#0D1617]/80 backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2EE59D]',
              isInWatchlist
                ? 'border-[#2EE59D] text-[#2EE59D] shadow-[0_0_10px_-2px_rgba(46,229,157,0.55)]'
                : 'border-[#223638] text-[#E6EFEF] hover:border-[#2EE59D] hover:text-[#2EE59D]'
            )}
          >
            {isInWatchlist ? (
              <BookmarkSolid className="h-3.5 w-3.5" />
            ) : (
              <BookmarkOutline className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            disabled={isPending}
            aria-pressed={liked}
            aria-label={liked ? 'Unlike film' : 'Like film'}
            title={liked ? 'Unlike film' : 'Like film'}
            onClick={handleQuickLike}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-full border bg-[#0D1617]/80 backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rose-400',
              liked
                ? 'border-rose-400/80 text-rose-400 shadow-[0_0_10px_-2px_rgba(251,113,133,0.5)]'
                : 'border-[#223638] text-[#E6EFEF] hover:border-rose-400/70 hover:text-rose-400'
            )}
          >
            {liked ? (
              <HeartSolid className="h-3.5 w-3.5" />
            ) : (
              <HeartOutline className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      )}

      {/* Bottom Progress Bar — only rendered when progress > 0 */}
      {showBottomBar && (
        <div
          className={cn(
            'relative z-20 flex items-center gap-2 p-2.5 transition-opacity duration-200',
            actionMode === 'watchlist' &&
              'group-hover:opacity-0 group-focus-within:opacity-0'
          )}
        >
          <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-[#223638]/90">
            <div
              className="h-full rounded-full bg-[#2EE59D] transition-all duration-300"
              style={{ width: `${progressValue}%` }}
            />
          </div>
          <span className="shrink-0 text-[9px] font-medium text-[#A3B6B7] tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            {progressValue}%
          </span>
        </div>
      )}
    </Link>
  )
}

export default MovieCard
