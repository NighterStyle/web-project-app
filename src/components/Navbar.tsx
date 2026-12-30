'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { UserIcon } from '@heroicons/react/24/solid'
import type { NoirRank } from '@/lib/progression'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { label: 'DASHBOARD', href: '/' },
  { label: 'WATCHLIST', href: '/watchlist' },
  { label: 'LIBRARY', href: '/library' },
  { label: 'DISCOVER', href: '/discover' },
]

export interface NavbarUser {
  username: string
  avatarUrl: string | null
  level: number
  rank: NoirRank
}

export interface NavbarProps {
  user?: NavbarUser | null
}

function NavLinksList({ pathname }: { pathname: string | null }) {
  return (
    <nav className="hidden items-center gap-5 md:flex lg:gap-7">
      {NAV_ITEMS.map((item) => {
        const isActive =
          pathname !== null &&
          (item.href === '/'
            ? pathname === '/'
            : pathname === item.href || pathname.startsWith(`${item.href}/`))

        return (
          <Link
            key={item.label}
            href={item.href}
            className={cn(
              'relative whitespace-nowrap py-1 text-xs font-medium tracking-[0.12em] transition-colors',
              isActive
                ? 'text-[#2EE59D]'
                : 'text-[#8FA5A6] hover:text-[#E6EFEF]'
            )}
          >
            {item.label}
            {isActive && (
              <span className="absolute right-0 -bottom-[2px] left-0 h-[1.5px] bg-[#2EE59D] shadow-[0_0_8px_rgba(46,229,157,0.7)]" />
            )}
          </Link>
        )
      })}
    </nav>
  )
}

function ActiveNavLinks() {
  const pathname = usePathname()
  return <NavLinksList pathname={pathname} />
}

function NavbarSearchInput({
  value,
  onChange,
  onSubmit,
  disabled = false,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
  disabled?: boolean
}) {
  return (
    <form onSubmit={onSubmit} className="relative hidden sm:block">
      <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8FA5A6]" />
      <input
        type="search"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search"
        aria-label="Search films"
        className="h-9 w-40 rounded-full border border-[#223638] bg-[#142123]/80 pr-4 pl-9 text-xs text-[#E6EFEF] placeholder:text-[#8FA5A6]/80 transition-colors focus:border-[#2EE59D]/60 focus:outline-none lg:w-56"
      />
    </form>
  )
}

function NavbarSearch() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const isSearchPage = pathname === '/search'
  const rawUrlQuery = isSearchPage ? (searchParams.get('q') ?? '') : ''
  const urlQuery = rawUrlQuery.trim()
  const routeKey = `${pathname}\0${rawUrlQuery}`

  const [query, setQuery] = useState(rawUrlQuery)
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  if (routeKey !== prevRouteKey) {
    setPrevRouteKey(routeKey)
    setQuery(rawUrlQuery)
  }

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    const trimmed = query.trim()

    if (isSearchPage) {
      if (trimmed === urlQuery) {
        return
      }
    } else if (!trimmed) {
      return
    }

    debounceRef.current = setTimeout(() => {
      router.push(
        trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search'
      )
    }, 300)

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [query, isSearchPage, urlQuery, router])

  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    const trimmed = query.trim()
    router.push(
      trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search'
    )
  }

  return (
    <NavbarSearchInput
      value={query}
      onChange={setQuery}
      onSubmit={handleSearchSubmit}
    />
  )
}

export function Navbar({ user = null }: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#223638] bg-[#0D1617]/90 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
        {/* Left: Wordmark + Divider + Nav */}
        <div className="flex min-w-0 items-center gap-6 lg:gap-8">
          <Link
            href="/"
            className="group flex shrink-0 items-center py-1"
            aria-label="REELWATCH home"
          >
            <span className="font-display text-2xl font-semibold tracking-[0.16em] text-[#E6EFEF] transition-colors group-hover:text-[#2EE59D] sm:text-[1.75rem] lg:text-[2rem] lg:leading-none">
              REELWATCH
            </span>
          </Link>

          <span className="hidden h-8 w-px shrink-0 bg-[#223638] md:block" />

          <Suspense fallback={<NavLinksList pathname={null} />}>
            <ActiveNavLinks />
          </Suspense>
        </div>

        {/* Right: Search + Avatar / Sign In */}
        <div className="flex shrink-0 items-center gap-5">
          <Suspense
            fallback={
              <NavbarSearchInput
                value=""
                onChange={() => {}}
                onSubmit={(e) => e.preventDefault()}
                disabled
              />
            }
          >
            <NavbarSearch />
          </Suspense>

          {user ? (
            <Link
              href="/profile"
              aria-label={`${user.username} — Level ${user.level} ${user.rank}`}
              title={`${user.username} • ${user.rank}`}
              className="group relative flex shrink-0 items-center justify-center pb-1.5"
            >
              <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-[#2EE59D]/60 bg-[#142123] shadow-[0_0_16px_-4px_rgba(46,229,157,0.45)] transition-transform group-hover:scale-105 group-hover:border-[#2EE59D]">
                {user.avatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={user.avatarUrl}
                    alt={user.username}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-5 w-5 -translate-y-0.5 text-[#E6EFEF]/90" />
                )}
              </div>
              <span className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#223638] bg-[#0D1617] px-2 py-[2px] text-[9px] font-semibold leading-none tracking-[0.08em] text-[#E6EFEF]">
                LVL {user.level}
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 shrink-0 items-center rounded-lg border border-[#2EE59D]/55 bg-[#1E8A63]/25 px-4 text-[11px] font-semibold tracking-[0.12em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/45 hover:text-white hover:shadow-[0_0_18px_-5px_rgba(46,229,157,0.45)]"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

export default Navbar
