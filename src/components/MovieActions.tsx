'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  BookmarkIcon,
  EyeIcon,
  CheckCircleIcon,
  HeartIcon,
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid'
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
}

const STATUS_OPTIONS: {
  value: UserMovieStatus
  label: string
  Icon: typeof BookmarkIcon
}[] = [
  { value: 'watchlist', label: 'Watchlist', Icon: BookmarkIcon },
  { value: 'watching', label: 'Watching', Icon: EyeIcon },
  { value: 'watched', label: 'Watched', Icon: CheckCircleIcon },
]

export function MovieActions({
  tmdbId,
  isAuthenticated,
  initialRecord,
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
    <div className="space-y-4 rounded-xl border border-[#223638] bg-[#142123]/85 p-5 backdrop-blur-sm">
      {/* Status buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        {STATUS_OPTIONS.map(({ value, label, Icon }) => {
          const active = status === value
          return (
            <button
              key={value}
              type="button"
              disabled={isPending}
              aria-pressed={active}
              onClick={() => handleStatus(value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium tracking-[0.08em] uppercase transition-all',
                active
                  ? 'border-[#2EE59D] bg-[#1E8A63]/35 text-[#2EE59D] shadow-[0_0_16px_-5px_rgba(46,229,157,0.5)]'
                  : 'border-[#223638] bg-[#0D1617]/80 text-[#8FA5A6] hover:border-[#2EE59D]/50 hover:text-[#E6EFEF]',
                'disabled:opacity-60'
              )}
            >
              <Icon className="h-4 w-4" />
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
            'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium tracking-[0.08em] uppercase transition-all',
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
            maxRating={10}
            editable
            size="sm"
            tone="gold"
            onChange={handleRating}
          />
          <span className="text-xs font-semibold text-[#E6EFEF] tabular-nums">
            {rating ? `${rating} / 10` : 'Unrated'}
          </span>
        </div>

        {!isAuthenticated && (
          <span className="text-[11px] text-[#8FA5A6]">
            Sign in required to save tracking data.
          </span>
        )}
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
