import { Suspense } from 'react'
import { WatchlistGrid } from '@/components/WatchlistGrid'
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
  const { items } = await getUserCollectionMovies(['watchlist', 'watching'], {
    orderBy: 'stable',
  })

  return <WatchlistGrid initialItems={items} />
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
