'use client'

import { useEffect, useRef, useState } from 'react'
import {
  BarsArrowDownIcon,
  CheckIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline'
import { cn } from '@/lib/utils'

export type WatchlistSortOption = 'added_desc' | 'rating_desc' | 'year_desc'

export interface SortMenuOption<T extends string = string> {
  value: T
  label: string
}

const DEFAULT_SORT_OPTIONS: readonly SortMenuOption<WatchlistSortOption>[] = [
  { value: 'added_desc', label: 'Date Added' },
  { value: 'rating_desc', label: 'Rating (Highest)' },
  { value: 'year_desc', label: 'Release Date (Newest)' },
]

export interface WatchlistSortMenuProps<T extends string = WatchlistSortOption> {
  value: T
  onChange: (value: T) => void
  options?: readonly SortMenuOption<T>[]
  ariaLabelPrefix?: string
  className?: string
}

export function WatchlistSortMenu<T extends string = WatchlistSortOption>({
  value,
  onChange,
  options,
  ariaLabelPrefix = 'Sort by',
  className,
}: WatchlistSortMenuProps<T>) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const resolvedOptions = (options ??
    DEFAULT_SORT_OPTIONS) as readonly SortMenuOption<T>[]
  const activeOption =
    resolvedOptions.find((opt) => opt.value === value) ?? resolvedOptions[0]

  useEffect(() => {
    if (!open) return

    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }

    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${ariaLabelPrefix} ${activeOption.label}`}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'inline-flex h-8 max-w-full items-center gap-2 rounded-lg border bg-[#0D1617]/80 px-3 text-xs backdrop-blur-md transition-all duration-150 ease-out focus-visible:outline-none',
          open
            ? 'border-[#2EE59D]/70 text-[#E6EFEF] shadow-[0_0_16px_-6px_rgba(46,229,157,0.5)]'
            : 'border-white/10 text-[#C9D6D7] hover:border-[#2EE59D]/45 hover:text-[#E6EFEF]'
        )}
      >
        <BarsArrowDownIcon className="h-3.5 w-3.5 shrink-0 text-[#2EE59D]/85" />
        <span className="truncate">
          <span className="text-[#8FA5A6]">Sort by:</span>{' '}
          <span className="font-medium text-[#E6EFEF]">
            {activeOption.label}
          </span>
        </span>
        <ChevronDownIcon
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-[#8FA5A6] transition-transform duration-200',
            open && 'rotate-180 text-[#2EE59D]'
          )}
        />
      </button>

      <div
        aria-hidden={!open}
        className={cn(
          'absolute right-0 z-40 mt-2 w-56 max-w-[calc(100vw-2rem)] origin-top-right overflow-hidden rounded-lg border border-white/10 bg-[#0D1617]/95 py-1 shadow-xl backdrop-blur-md transition-all duration-150 ease-out',
          open
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-1 scale-95 opacity-0'
        )}
      >
        <ul role="listbox" aria-label={ariaLabelPrefix}>
          {resolvedOptions.map((opt) => {
            const isSelected = opt.value === value
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  tabIndex={open ? 0 : -1}
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors',
                    isSelected
                      ? 'bg-[#2EE59D]/12 font-medium text-[#2EE59D]'
                      : 'text-[#C9D6D7] hover:bg-white/5 hover:text-[#E6EFEF]'
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#2EE59D]" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

export default WatchlistSortMenu
