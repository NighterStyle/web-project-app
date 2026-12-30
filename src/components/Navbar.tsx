'use client'

import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Bars3Icon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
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

function isNavItemActive(pathname: string | null, href: string): boolean {
  if (pathname === null) {
    return false
  }
  return href === '/'
    ? pathname === '/'
    : pathname === href || pathname.startsWith(`${href}/`)
}

function NavLinksList({ pathname }: { pathname: string | null }) {
  return (
    <nav className="hidden items-center gap-5 md:flex lg:gap-7">
      {NAV_ITEMS.map((item) => {
        const isActive = isNavItemActive(pathname, item.href)

        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'relative whitespace-nowrap rounded py-1 text-xs font-medium tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2EE59D]/70',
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

function PhoneSearchTrigger({ isActive }: { isActive: boolean }) {
  return (
    <Link
      href="/search"
      aria-label="Search films"
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-[#142123]/80 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2EE59D]/70 sm:hidden',
        isActive
          ? 'border-[#2EE59D]/60 text-[#2EE59D]'
          : 'border-[#223638] text-[#8FA5A6] hover:border-[#2EE59D]/45 hover:text-[#E6EFEF]'
      )}
    >
      <MagnifyingGlassIcon className="h-4 w-4" />
    </Link>
  )
}

function ActivePhoneSearchTrigger() {
  const pathname = usePathname()
  return <PhoneSearchTrigger isActive={pathname === '/search'} />
}

function MobileNavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string | null
  onNavigate: () => void
}) {
  const isSearchActive = pathname === '/search'

  return (
    <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
      {NAV_ITEMS.map((item) => {
        const isActive = isNavItemActive(pathname, item.href)

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex min-h-[44px] items-center rounded-lg border px-3.5 py-2.5 text-xs font-medium tracking-[0.12em] transition-colors',
              isActive
                ? 'border-[#2EE59D]/45 bg-[#1E8A63]/20 text-[#2EE59D]'
                : 'border-transparent text-[#8FA5A6] hover:bg-[#142123]/80 hover:text-[#E6EFEF]'
            )}
          >
            {item.label}
          </Link>
        )
      })}

      <Link
        href="/search"
        onClick={onNavigate}
        aria-current={isSearchActive ? 'page' : undefined}
        className={cn(
          'flex min-h-[44px] items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs font-medium tracking-[0.12em] transition-colors sm:hidden',
          isSearchActive
            ? 'border-[#2EE59D]/45 bg-[#1E8A63]/20 text-[#2EE59D]'
            : 'border-transparent text-[#8FA5A6] hover:bg-[#142123]/80 hover:text-[#E6EFEF]'
        )}
      >
        <MagnifyingGlassIcon className="h-4 w-4 shrink-0" />
        SEARCH
      </Link>
    </nav>
  )
}

function ActiveMobileNavLinks({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname()
  const prevPathnameRef = useRef(pathname)

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname
      onNavigate()
    }
  }, [pathname, onNavigate])

  return <MobileNavLinks pathname={pathname} onNavigate={onNavigate} />
}

export function Navbar({ user = null }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  useEffect(() => {
    if (!menuOpen) {
      return
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)')

    function handleViewportChange(e: MediaQueryListEvent) {
      if (e.matches) {
        setMenuOpen(false)
      }
    }

    mediaQuery.addEventListener('change', handleViewportChange)
    return () => mediaQuery.removeEventListener('change', handleViewportChange)
  }, [])

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-[#223638] bg-[#0D1617]/90 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:gap-4 sm:px-8 lg:px-10">
          {/* Left: Wordmark + Divider + Nav */}
          <div className="flex min-w-0 items-center gap-6 lg:gap-8">
            <Link
              href="/"
              className="group flex shrink-0 items-center py-1"
              aria-label="REELWATCH home"
            >
              <span className="font-display text-xl font-semibold tracking-[0.14em] text-[#E6EFEF] transition-colors group-hover:text-[#2EE59D] sm:text-[1.75rem] sm:tracking-[0.16em] lg:text-[2rem] lg:leading-none">
                REELWATCH
              </span>
            </Link>

            <span className="hidden h-8 w-px shrink-0 bg-[#223638] md:block" />

            <Suspense fallback={<NavLinksList pathname={null} />}>
              <ActiveNavLinks />
            </Suspense>
          </div>

          {/* Right: Search + Avatar / Sign In + Mobile Toggle */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-4 lg:gap-5">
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

            <Suspense fallback={<PhoneSearchTrigger isActive={false} />}>
              <ActivePhoneSearchTrigger />
            </Suspense>

            {user ? (
              <Link
                href="/profile"
                aria-label={`${user.username} — Level ${user.level} ${user.rank}`}
                title={`${user.username} • ${user.rank}`}
                className="group relative flex shrink-0 items-center justify-center"
              >
                <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#2EE59D]/60 bg-[#142123] shadow-[0_0_16px_-4px_rgba(46,229,157,0.45)] transition-transform group-hover:scale-105 group-hover:border-[#2EE59D] sm:h-10 sm:w-10">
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
                <span className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#223638] bg-[#0D1617] px-2 py-[2px] text-[9px] font-semibold leading-none tracking-[0.08em] text-[#E6EFEF]">
                  LVL {user.level}
                </span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-9 shrink-0 items-center rounded-lg border border-[#2EE59D]/55 bg-[#1E8A63]/25 px-3 text-[11px] font-semibold tracking-[0.12em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/45 hover:text-white hover:shadow-[0_0_18px_-5px_rgba(46,229,157,0.45)] sm:px-4"
              >
                Sign In
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={
                menuOpen ? 'Close navigation menu' : 'Open navigation menu'
              }
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#223638] bg-[#142123]/80 text-[#E6EFEF] transition-colors hover:border-[#2EE59D]/60 hover:text-[#2EE59D] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2EE59D]/70 md:hidden"
            >
              {menuOpen ? (
                <XMarkIcon className="h-5 w-5" />
              ) : (
                <Bars3Icon className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            id="mobile-nav-menu"
            className="absolute inset-x-0 top-full border-t border-[#223638] bg-[#0D1617]/95 px-4 py-3 shadow-[0_20px_40px_-16px_rgba(0,0,0,0.9)] backdrop-blur-md sm:px-8 md:hidden"
          >
            <Suspense
              fallback={
                <MobileNavLinks pathname={null} onNavigate={closeMenu} />
              }
            >
              <ActiveMobileNavLinks onNavigate={closeMenu} />
            </Suspense>
          </div>
        )}
      </header>

      {menuOpen && (
        <div
          aria-hidden="true"
          onClick={closeMenu}
          className="fixed inset-0 top-[76px] z-40 bg-black/55 backdrop-blur-[2px] md:hidden"
        />
      )}
    </>
  )
}

export default Navbar
