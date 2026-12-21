import { Suspense } from 'react'
import Link from 'next/link'
import { BookmarkIcon } from '@heroicons/react/24/outline'
import { MovieCard } from '@/components/MovieCard'
import { getUserCollectionMovies } from '@/lib/user-movies'

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="aspect-[2/3] animate-pulse rounded-lg border border-[#223638] bg-[#142123]/60"
        />
      ))}
    </div>
  )
}

async function WatchlistContent() {
  const { items } = await getUserCollectionMovies(['watchlist', 'watching'])

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-20 text-center">
        <BookmarkIcon className="h-10 w-10 text-[#2EE59D]/50" />
        <h2 className="font-display mt-4 text-lg font-semibold tracking-[0.1em] text-[#E6EFEF] uppercase">
          Your Watchlist Is Empty
        </h2>
        <p className="mt-2 max-w-sm text-xs text-[#8FA5A6]">
          Add films from the dashboard or discover catalog to start tracking what you want to watch next.
        </p>
        <Link
          href="/discover"
          className="mt-6 inline-flex items-center rounded-lg border border-[#2EE59D]/60 bg-[#1E8A63]/35 px-5 py-2 text-xs font-semibold tracking-[0.12em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/60"
        >
          Browse Discover
        </Link>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map(({ movie }, idx) => (
        <MovieCard
          key={movie.id}
          movie={movie}
          actionMode="watchlist"
          toneIndex={idx}
        />
      ))}
    </div>
  )
}

export default function WatchlistPage() {
  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center gap-4">
        <h1 className="font-display shrink-0 text-xl font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
          Watchlist
        </h1>
        <div className="h-px flex-1 bg-[#223638]" />
      </div>

      <Suspense fallback={<GridSkeleton />}>
        <WatchlistContent />
      </Suspense>
    </div>
  )
}
