'use client'

import { useState } from 'react'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'
import { StarIcon as StarOutline } from '@heroicons/react/24/outline'
import { cn } from '@/lib/utils'

export interface StarRatingProps {
  rating?: number | null
  maxRating?: number
  editable?: boolean
  onChange?: (rating: number) => void
  size?: 'sm' | 'md' | 'lg'
  tone?: 'gold' | 'emerald'
}

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
}

export function StarRating({
  rating = 0,
  maxRating = 5,
  editable = false,
  onChange,
  size = 'md',
  tone = 'gold',
}: StarRatingProps) {
  const [hoveredRating, setHoveredRating] = useState<number | null>(null)

  const activeRating = hoveredRating !== null ? hoveredRating : (rating ?? 0)
  const iconSize = sizeClasses[size]
  const activeColor = tone === 'emerald' ? 'text-[#2EE59D]' : 'text-[#F5B942]'

  return (
    <div
      className="inline-flex items-center gap-1"
      onMouseLeave={() => editable && setHoveredRating(null)}
    >
      {Array.from({ length: maxRating }, (_, index) => {
        const starValue = index + 1
        const isFilled = starValue <= activeRating

        return (
          <button
            key={starValue}
            type="button"
            disabled={!editable}
            onClick={() => editable && onChange?.(starValue)}
            onMouseEnter={() => editable && setHoveredRating(starValue)}
            className={cn(
              'group rounded-sm transition-transform focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2EE59D]/70',
              editable ? 'cursor-pointer hover:scale-110' : 'cursor-default'
            )}
            aria-label={editable ? `Rate ${starValue} of ${maxRating}` : undefined}
          >
            {isFilled ? (
              <StarSolid className={cn(iconSize, activeColor)} />
            ) : (
              <StarOutline
                className={cn(
                  iconSize,
                  'text-[#5A7476]',
                  editable && 'transition-colors group-hover:text-[#F5B942]/70'
                )}
              />
            )}
          </button>
        )
      })}
    </div>
  )
}

export default StarRating
