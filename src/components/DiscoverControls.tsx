'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  CheckIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { cn } from '@/lib/utils'

export interface DiscoverControlsProps {
  genres: { id: number; name: string }[]
  initialQuery: string
  initialGenre: string
  initialYear: string
  initialSort: string
}

interface SelectOption {
  value: string
  label: string
}

interface FilterSelectProps {
  value: string
  options: SelectOption[]
  ariaLabel: string
  isHighlighted?: boolean
  onChange: (value: string) => void
  className?: string
}

function FilterSelect({
  value,
  options,
  ariaLabel,
  isHighlighted = false,
  onChange,
  className,
}: FilterSelectProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const selected = options.find((opt) => opt.value === value) ?? options[0]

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
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex h-9 w-full items-center justify-between gap-2.5 rounded-lg border bg-[#0D1617] px-3.5 text-xs font-medium tracking-[0.03em] transition-all focus-visible:outline-none',
          open
            ? 'border-[#2EE59D] text-[#E6EFEF] shadow-[0_0_16px_-6px_rgba(46,229,157,0.55)]'
            : isHighlighted
              ? 'border-[#2EE59D]/50 text-[#2EE59D] hover:border-[#2EE59D]'
              : 'border-[#223638] text-[#E6EFEF] hover:border-[#2EE59D]/50'
        )}
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDownIcon
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-[#8FA5A6] transition-transform duration-200',
            open && 'rotate-180 text-[#2EE59D]'
          )}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 z-40 mt-2 max-h-64 w-full min-w-[168px] overflow-y-auto rounded-lg border border-[#223638] bg-[#101B1D] py-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.85)] backdrop-blur-md"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    if (opt.value !== value) {
                      onChange(opt.value)
                    }
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors',
                    isSelected
                      ? 'bg-[#1E8A63]/20 font-medium text-[#2EE59D]'
                      : 'text-[#C9D6D7] hover:bg-[#142123] hover:text-[#E6EFEF]'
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
      )}
    </div>
  )
}

const CURRENT_YEAR = new Date().getFullYear()
const YEAR_OPTIONS: SelectOption[] = [
  { value: '', label: 'All Years' },
  ...Array.from({ length: 45 }, (_, i) => {
    const y = String(CURRENT_YEAR - i)
    return { value: y, label: y }
  }),
]

const SORT_OPTIONS: SelectOption[] = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'vote_average.desc', label: 'Highest Rated' },
  { value: 'primary_release_date.desc', label: 'Newest Releases' },
]

export function DiscoverControls({
  genres,
  initialQuery,
  initialGenre,
  initialYear,
  initialSort,
}: DiscoverControlsProps) {
  const router = useRouter()
  const [query, setQuery] = useState(initialQuery)
  const [genre, setGenre] = useState(initialGenre)
  const [year, setYear] = useState(initialYear)
  const [sort, setSort] = useState(initialSort)

  const genreOptions: SelectOption[] = [
    { value: '', label: 'All Genres' },
    ...genres.map((item) => ({ value: String(item.id), label: item.name })),
  ]

  function navigateWithParams(next: {
    q?: string
    genre?: string
    year?: string
    sort?: string
  }) {
    const params = new URLSearchParams()
    const qVal = (next.q ?? query).trim()
    const gVal = next.genre ?? genre
    const yVal = next.year ?? year
    const sVal = next.sort ?? sort

    if (qVal) params.set('q', qVal)
    if (gVal) params.set('genre', gVal)
    if (yVal) params.set('year', yVal)
    if (sVal && sVal !== 'popularity.desc') params.set('sort', sVal)

    const qs = params.toString()
    router.push(qs ? `/discover?${qs}` : '/discover')
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    navigateWithParams({ q: query })
  }

  function handleReset() {
    setQuery('')
    setGenre('')
    setYear('')
    setSort('popularity.desc')
    router.push('/discover')
  }

  const hasFilters = Boolean(
    query.trim() || genre || year || sort !== 'popularity.desc'
  )

  return (
    <form
      onSubmit={handleSubmit}
      className="relative z-30 flex flex-wrap items-center gap-3 rounded-xl border border-[#223638] bg-[#142123]/80 p-3.5 backdrop-blur-sm"
    >
      <div className="relative min-w-[200px] flex-1">
        <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8FA5A6]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any film title..."
          className="h-9 w-full rounded-lg border border-[#223638] bg-[#0D1617] pr-3.5 pl-10 text-xs text-[#E6EFEF] placeholder:text-[#8FA5A6]/70 transition-colors focus:border-[#2EE59D] focus:outline-none"
        />
      </div>

      <FilterSelect
        value={genre}
        options={genreOptions}
        ariaLabel="Filter by genre"
        isHighlighted={Boolean(genre)}
        className="w-[140px]"
        onChange={(val) => {
          setGenre(val)
          navigateWithParams({ q: '', genre: val })
        }}
      />

      <FilterSelect
        value={year}
        options={YEAR_OPTIONS}
        ariaLabel="Filter by release year"
        isHighlighted={Boolean(year)}
        className="w-[120px]"
        onChange={(val) => {
          setYear(val)
          navigateWithParams({ q: '', year: val })
        }}
      />

      <FilterSelect
        value={sort}
        options={SORT_OPTIONS}
        ariaLabel="Sort movies"
        isHighlighted={sort !== 'popularity.desc'}
        className="w-[152px]"
        onChange={(val) => {
          setSort(val)
          navigateWithParams({ q: '', sort: val })
        }}
      />

      <div className="flex shrink-0 items-center">
        <button
          type="submit"
          className="h-9 min-w-[92px] shrink-0 rounded-lg border border-[#2EE59D]/60 bg-[#1E8A63]/35 px-4 text-xs font-semibold tracking-[0.1em] text-[#E6EFEF] uppercase transition-all duration-300 hover:border-[#2EE59D] hover:bg-[#1E8A63]/60 hover:text-white"
        >
          Apply
        </button>

        <div
          aria-hidden={!hasFilters}
          className={cn(
            'overflow-hidden transition-[max-width,opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
            hasFilters
              ? 'max-w-[128px] translate-x-0 opacity-100'
              : 'pointer-events-none max-w-0 -translate-x-2 opacity-0'
          )}
        >
          <div className="pl-3">
            <button
              type="button"
              tabIndex={hasFilters ? 0 : -1}
              onClick={handleReset}
              className="inline-flex h-9 min-w-[96px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#223638] bg-[#0D1617]/75 px-4 text-xs font-semibold tracking-[0.1em] text-[#8FA5A6] uppercase whitespace-nowrap transition-colors duration-300 hover:border-[#2EE59D]/50 hover:text-[#E6EFEF]"
            >
              <XMarkIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}

export default DiscoverControls
