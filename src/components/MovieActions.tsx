'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  BookmarkIcon,
  EyeIcon,
  CheckCircleIcon,
  HeartIcon,
  ChatBubbleLeftIcon,
} from '@heroicons/react/24/outline'
import {
  BookmarkIcon as BookmarkSolid,
  EyeIcon as EyeSolid,
  CheckCircleIcon as CheckCircleSolid,
  HeartIcon as HeartSolid,
} from '@heroicons/react/24/solid'
import {
  setMovieStatus,
  toggleMovieLike,
  setMovieRating,
  removeMovieTracking,
} from '@/app/actions/movies'
import { StarRating } from '@/components/StarRating'
import type { UserMovie, UserMovieStatus } from '@/types/database'
import { cn } from '@/lib/utils'

export interface MovieActionsProps {
  tmdbId: number
  isAuthenticated: boolean
  initialRecord: UserMovie | null
  reviewCount?: number
}

const STATUS_OPTIONS: {
  value: UserMovieStatus
  label: string
  Icon: typeof BookmarkIcon
  ActiveIcon: typeof BookmarkSolid
}[] = [
  {
    value: 'watchlist',
    label: 'Watchlist',
    Icon: BookmarkIcon,
    ActiveIcon: BookmarkSolid,
  },
  {
    value: 'watching',
    label: 'Watching',
    Icon: EyeIcon,
    ActiveIcon: EyeSolid,
  },
  {
    value: 'watched',
    label: 'Watched',
    Icon: CheckCircleIcon,
    ActiveIcon: CheckCircleSolid,
  },
]

export function MovieActions({
  tmdbId,
  isAuthenticated,
  initialRecord,
  reviewCount = 0,
}: MovieActionsProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [status, setStatus] = useState<UserMovieStatus | null>(
    initialRecord?.status ?? null
  )
  const [liked, setLiked] = useState<boolean>(initialRecord?.liked ?? false)
  const [rating, setRating] = useState<number | null>(
    initialRecord?.user_rating ?? null
  )
  const [error, setError] = useState<string | null>(null)

  function requireAuth(): boolean {
    if (!isAuthenticated) {
      router.push(`/login?next=/movie/${tmdbId}`)
      return false
    }
    return true
  }

  function handleStatus(nextStatus: UserMovieStatus) {
    if (!requireAuth()) return
    setError(null)

    if (status === nextStatus) {
      const prev = { status, liked, rating }
      setStatus(null)
      setLiked(false)
      setRating(null)

      startTransition(async () => {
        const res = await removeMovieTracking(tmdbId)
        if (res.authRequired) {
          router.push(`/login?next=/movie/${tmdbId}`)
          return
        }
        if (res.error) {
          setStatus(prev.status)
          setLiked(prev.liked)
          setRating(prev.rating)
          setError(res.error)
        }
      })
      return
    }

    const prev = status
    setStatus(nextStatus)

    startTransition(async () => {
      const res = await setMovieStatus(tmdbId, nextStatus)
      if (res.authRequired) {
        router.push(`/login?next=/movie/${tmdbId}`)
        return
      }
      if (res.error) {
        setStatus(prev)
        setError(res.error)
      }
    })
  }

  function handleLike() {
    if (!requireAuth()) return
    setError(null)
    const nextLiked = !liked
    const prevStatus = status
    setLiked(nextLiked)
    if (!status) setStatus('watchlist')

    startTransition(async () => {
      const res = await toggleMovieLike(tmdbId, nextLiked)
      if (res.authRequired) {
        router.push(`/login?next=/movie/${tmdbId}`)
        return
      }
      if (res.error) {
        setLiked(!nextLiked)
        setStatus(prevStatus)
        setError(res.error)
      }
    })
  }

  function handleRating(nextRating: number) {
    if (!requireAuth()) return
    setError(null)
    const resolvedRating = rating === nextRating ? null : nextRating
    const prevRating = rating
    const prevStatus = status
    setRating(resolvedRating)
    if (!status && resolvedRating !== null) setStatus('watched')

    startTransition(async () => {
      const res = await setMovieRating(tmdbId, resolvedRating)
      if (res.authRequired) {
        router.push(`/login?next=/movie/${tmdbId}`)
        return
      }
      if (res.error) {
        setRating(prevRating)
        setStatus(prevStatus)
        setError(res.error)
      }
    })
  }

  return (
    <div className="space-y-4 rounded-xl border border-[#223638] bg-[#142123]/85 p-4 sm:p-5 backdrop-blur-sm">
      {/* Status buttons */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
        {STATUS_OPTIONS.map(({ value, label, Icon, ActiveIcon }) => {
          const active = status === value
          const isPrimaryEmptyCta = status === null && value === 'watchlist'
          return (
            <button
              key={value}
              type="button"
              disabled={isPending}
              aria-pressed={active}
              onClick={() => handleStatus(value)}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium tracking-[0.08em] uppercase transition-all',
                active
                  ? 'border-[#2EE59D] bg-[#1E8A63]/35 text-[#2EE59D] shadow-[0_0_16px_-5px_rgba(46,229,157,0.5)]'
                  : isPrimaryEmptyCta
                    ? 'border-[#2EE59D]/55 bg-[#1E8A63]/20 text-[#E6EFEF] hover:border-[#2EE59D] hover:bg-[#1E8A63]/40 hover:text-white'
                    : 'border-[#223638] bg-[#0D1617]/80 text-[#8FA5A6] hover:border-[#2EE59D]/50 hover:text-[#E6EFEF]',
                'disabled:opacity-60'
              )}
            >
              {active ? (
                <ActiveIcon className="h-4 w-4" />
              ) : (
                <Icon className="h-4 w-4" />
              )}
              <span>{label}</span>
            </button>
          )
        })}

        <button
          type="button"
          disabled={isPending}
          onClick={handleLike}
          aria-pressed={liked}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium tracking-[0.08em] uppercase transition-all',
            liked
              ? 'border-[#2EE59D] bg-[#1E8A63]/25 text-[#2EE59D] shadow-[0_0_16px_-5px_rgba(46,229,157,0.45)]'
              : 'border-[#223638] bg-[#0D1617]/80 text-[#8FA5A6] hover:border-[#2EE59D]/50 hover:text-[#E6EFEF]',
            'disabled:opacity-60'
          )}
        >
          {liked ? (
            <HeartSolid className="h-4 w-4 text-[#2EE59D]" />
          ) : (
            <HeartIcon className="h-4 w-4" />
          )}
          <span>{liked ? 'Liked' : 'Like'}</span>
        </button>
      </div>

      {/* Rating picker */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#223638]/80 pt-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[11px] font-medium tracking-[0.12em] text-[#8FA5A6] uppercase">
            Your Rating
          </span>
          <StarRating
            rating={rating}
            maxRating={5}
            editable
            size="sm"
            tone="gold"
            onChange={handleRating}
          />
          <span
            className={cn(
              'text-xs tabular-nums',
              rating
                ? 'font-semibold text-[#E6EFEF]'
                : 'font-medium text-[#8FA5A6]'
            )}
          >
            {rating ? `${rating} / 5` : 'Rate this film'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isAuthenticated && (
            <span className="text-[11px] text-[#8FA5A6]">
              Sign in required to save tracking data.
            </span>
          )}
          <a
            href="#reviews"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8FA5A6] transition-colors hover:text-[#2EE59D]"
          >
            <ChatBubbleLeftIcon className="h-3.5 w-3.5" />
            <span>
              {reviewCount > 0
                ? `${reviewCount} ${reviewCount === 1 ? 'Review' : 'Reviews'}`
                : 'Write a review'}
            </span>
          </a>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  )
}

export default MovieActions
