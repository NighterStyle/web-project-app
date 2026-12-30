'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  PencilSquareIcon,
  TrashIcon,
  UserIcon,
} from '@heroicons/react/24/outline'
import { StarIcon } from '@heroicons/react/24/solid'
import { deleteMovieReview, upsertMovieReview } from '@/app/actions/reviews'
import { StarRating } from '@/components/StarRating'
import type { MovieReviewWithAuthor } from '@/types/database'
import { cn } from '@/lib/utils'

export interface MovieReviewsProps {
  tmdbId: number
  isAuthenticated: boolean
  currentUserId: string | null
  initialUserRating: number | null
  initialReviews: MovieReviewWithAuthor[]
}

const MAX_REVIEW_LENGTH = 1500
const INITIAL_VISIBLE_COUNT = 3
const LONG_REVIEW_CHAR_THRESHOLD = 240

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''
  return dateFormatter.format(date)
}

function isLongReview(body: string): boolean {
  return body.length > LONG_REVIEW_CHAR_THRESHOLD || body.split('\n').length > 4
}

export function MovieReviews({
  tmdbId,
  isAuthenticated,
  currentUserId,
  initialUserRating,
  initialReviews,
}: MovieReviewsProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isComposerOpen, setIsComposerOpen] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [body, setBody] = useState('')
  const [rating, setRating] = useState<number | null>(initialUserRating)
  const [error, setError] = useState<string | null>(null)

  const ownReview = useMemo(
    () =>
      currentUserId
        ? initialReviews.find((review) => review.user_id === currentUserId) ??
          null
        : null,
    [currentUserId, initialReviews]
  )

  const sortedReviews = useMemo(() => {
    return [...initialReviews].sort((a, b) => {
      if (currentUserId) {
        if (a.user_id === currentUserId && b.user_id !== currentUserId) {
          return -1
        }
        if (b.user_id === currentUserId && a.user_id !== currentUserId) {
          return 1
        }
      }
      return (
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      )
    })
  }, [currentUserId, initialReviews])

  const visibleReviews = showAll
    ? sortedReviews
    : sortedReviews.slice(0, INITIAL_VISIBLE_COUNT)

  function handleToggleComposer() {
    if (!isAuthenticated) {
      router.push(`/login?next=/movie/${tmdbId}`)
      return
    }

    if (isComposerOpen) {
      setIsComposerOpen(false)
      setError(null)
      return
    }

    setBody(ownReview?.body ?? '')
    setRating(ownReview ? ownReview.rating : initialUserRating)
    setError(null)
    setIsComposerOpen(true)
  }

  function handleCancel() {
    setIsComposerOpen(false)
    setError(null)
  }

  function handleRatingChange(nextRating: number) {
    setRating((prev) => (prev === nextRating ? null : nextRating))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const trimmed = body.trim()
    if (trimmed.length === 0) {
      setError('Please write a brief take before posting.')
      return
    }

    startTransition(async () => {
      const res = await upsertMovieReview(tmdbId, trimmed, rating)
      if (res.authRequired) {
        router.push(`/login?next=/movie/${tmdbId}`)
        return
      }
      if (res.error) {
        setError(res.error)
        return
      }
      setIsComposerOpen(false)
      router.refresh()
    })
  }

  function handleDelete() {
    setError(null)
    startTransition(async () => {
      const res = await deleteMovieReview(tmdbId)
      if (res.authRequired) {
        router.push(`/login?next=/movie/${tmdbId}`)
        return
      }
      if (res.error) {
        setError(res.error)
        return
      }
      setBody('')
      setRating(initialUserRating)
      setIsComposerOpen(false)
      router.refresh()
    })
  }

  function toggleExpanded(reviewId: string) {
    setExpandedIds((prev) => ({ ...prev, [reviewId]: !prev[reviewId] }))
  }

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center gap-3">
        <div className="flex shrink-0 items-center gap-2">
          <h2 className="font-display text-sm font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
            Reviews
          </h2>
          <span className="text-xs font-medium text-[#8FA5A6] tabular-nums">
            ({sortedReviews.length})
          </span>
        </div>

        <div className="h-px flex-1 bg-[#223638]" />

        <button
          type="button"
          onClick={handleToggleComposer}
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium tracking-[0.06em] transition-all',
            isComposerOpen
              ? 'border-[#2EE59D]/60 bg-[#1E8A63]/20 text-[#2EE59D]'
              : 'border-[#223638] bg-[#142123]/80 text-[#8FA5A6] hover:border-[#2EE59D]/50 hover:text-[#E6EFEF]'
          )}
        >
          <PencilSquareIcon className="h-3.5 w-3.5" />
          <span>{ownReview ? 'Edit Review' : 'Write Review'}</span>
        </button>
      </div>

      {/* Collapsible Inline Composer */}
      {isComposerOpen && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3.5 rounded-xl border border-[#223638] bg-[#142123]/80 p-4 backdrop-blur-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-medium tracking-[0.12em] text-[#8FA5A6] uppercase">
                Rating
              </span>
              <StarRating
                rating={rating}
                maxRating={10}
                editable
                size="sm"
                tone="gold"
                onChange={handleRatingChange}
              />
              <span className="text-xs font-medium text-[#E6EFEF] tabular-nums">
                {rating !== null ? `${rating} / 10` : 'Optional'}
              </span>
            </div>
            <span className="text-[11px] text-[#8FA5A6] tabular-nums">
              {body.length} / {MAX_REVIEW_LENGTH}
            </span>
          </div>

          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            maxLength={MAX_REVIEW_LENGTH}
            disabled={isPending}
            placeholder="Write a brief take on this film..."
            aria-label="Review text"
            className="w-full resize-y rounded-lg border border-[#223638] bg-[#0D1617]/80 px-3.5 py-2.5 text-sm leading-relaxed text-[#E6EFEF] placeholder-[#5F7677] transition-colors focus:border-[#2EE59D]/70 focus:outline-none disabled:opacity-60"
          />

          {error && (
            <p role="alert" className="text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center rounded-lg border border-[#2EE59D]/70 bg-[#1E8A63]/35 px-3.5 py-1.5 text-xs font-medium tracking-[0.06em] text-[#E6EFEF] transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/50 hover:shadow-[0_0_16px_-5px_rgba(46,229,157,0.5)] disabled:opacity-60"
              >
                {isPending
                  ? 'Saving...'
                  : ownReview
                    ? 'Save'
                    : 'Post Review'}
              </button>

              <button
                type="button"
                disabled={isPending}
                onClick={handleCancel}
                className="inline-flex items-center rounded-lg border border-[#223638] bg-[#0D1617]/70 px-3 py-1.5 text-xs font-medium text-[#8FA5A6] transition-colors hover:border-[#344B4E] hover:text-[#E6EFEF] disabled:opacity-60"
              >
                Cancel
              </button>
            </div>

            {ownReview && (
              <button
                type="button"
                disabled={isPending}
                onClick={handleDelete}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#8FA5A6] transition-colors hover:text-red-300 disabled:opacity-60"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </form>
      )}

      {/* Review List or Understated Empty State */}
      {sortedReviews.length === 0 ? (
        <p className="text-sm text-[#8FA5A6]">
          No reviews yet — be the first to share a brief take.
        </p>
      ) : (
        <div className="space-y-3">
          {visibleReviews.map((review) => {
            const isOwn = currentUserId === review.user_id
            const long = isLongReview(review.body)
            const isExpanded = Boolean(expandedIds[review.id])
            const displayName = review.username?.trim() || 'Curator'

            return (
              <article
                key={review.id}
                className="space-y-2.5 rounded-lg border border-[#223638]/80 bg-[#142123]/55 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#223638] bg-[#0D1617]">
                      {review.avatar_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={review.avatar_url}
                          alt={displayName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UserIcon className="h-3.5 w-3.5 text-[#8FA5A6]" />
                      )}
                    </div>

                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="truncate text-xs font-medium text-[#E6EFEF]">
                        {displayName}
                      </span>
                      {isOwn && (
                        <span className="rounded border border-[#2EE59D]/35 bg-[#1E8A63]/20 px-1.5 py-0.5 text-[10px] font-medium tracking-[0.06em] text-[#2EE59D] uppercase">
                          You
                        </span>
                      )}
                      <span className="text-[11px] text-[#8FA5A6]">
                        {formatShortDate(review.updated_at)}
                      </span>
                    </div>
                  </div>

                  {review.rating !== null && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#223638] bg-[#0D1617]/75 px-2 py-0.5 text-xs font-medium text-[#E6EFEF] tabular-nums">
                      <StarIcon className="h-3 w-3 text-[#F5B942]" />
                      <span>{review.rating}/10</span>
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <p
                    className={cn(
                      'text-sm leading-relaxed whitespace-pre-line text-[#C9D6D7]',
                      long && !isExpanded && 'line-clamp-4'
                    )}
                  >
                    {review.body}
                  </p>
                  {long && (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(review.id)}
                      className="text-xs font-medium text-[#8FA5A6] transition-colors hover:text-[#2EE59D]"
                    >
                      {isExpanded ? 'Show less' : 'Read more'}
                    </button>
                  )}
                </div>
              </article>
            )
          })}

          {sortedReviews.length > INITIAL_VISIBLE_COUNT && (
            <div>
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="text-xs font-medium tracking-[0.06em] text-[#8FA5A6] transition-colors hover:text-[#2EE59D]"
              >
                {showAll
                  ? 'Show fewer'
                  : `Show all ${sortedReviews.length} reviews`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default MovieReviews
