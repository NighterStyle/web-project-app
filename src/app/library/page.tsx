import { Suspense } from 'react'
import Link from 'next/link'
import { CheckCircleIcon } from '@heroicons/react/24/outline'
import { MovieCard } from '@/components/MovieCard'
import { getUserCollectionMovies } from '@/lib/user-movies'
import { cn } from '@/lib/utils'

interface LibraryPageProps {
  searchParams: Promise<{ sort?: string }>
}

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

async function LibraryContent({ searchParams }: LibraryPageProps) {
  const params = await searchParams
  const sortMode = params.sort === 'rating' ? 'rating' : 'date'
  const { items } = await getUserCollectionMovies(['watched'])

  const sorted = [...items].sort((a, b) => {
    if (sortMode === 'rating') {
      return (b.userRating ?? b.movie.rating ?? 0) - (a.userRating ?? a.movie.rating ?? 0)
    }
    return b.updatedAt.localeCompare(a.updatedAt)
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-[200px] flex-1 items-center gap-4">
          <h1 className="font-display shrink-0 text-xl font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase">
            Library
          </h1>
          <div className="h-px flex-1 bg-[#223638]" />
        </div>

        <div className="flex items-center rounded-lg border border-[#223638] bg-[#142123] p-1">
          <Link
            href="/library?sort=date"
            className={cn(
              'rounded-md px-3 py-1 text-[11px] font-medium tracking-[0.08em] uppercase transition-colors',
              sortMode === 'date'
                ? 'bg-[#0D1617] text-[#2EE59D]'
                : 'text-[#8FA5A6] hover:text-[#E6EFEF]'
            )}
          >
            Recent
          </Link>
          <Link
            href="/library?sort=rating"
            className={cn(
              'rounded-md px-3 py-1 text-[11px] font-medium tracking-[0.08em] uppercase transition-colors',
              sortMode === 'rating'
                ? 'bg-[#0D1617] text-[#2EE59D]'
                : 'text-[#8FA5A6] hover:text-[#E6EFEF]'
            )}
          >
            Rating
          </Link>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#223638] bg-[#142123]/60 px-6 py-20 text-center">
          <CheckCircleIcon className="h-10 w-10 text-[#2EE59D]/50" />
          <h2 className="font-display mt-4 text-lg font-semibold tracking-[0.1em] text-[#E6EFEF] uppercase">
            No Watched Films Yet
          </h2>
          <p className="mt-2 max-w-sm text-xs text-[#8FA5A6]">
            Mark movies as watched to build your personal library and increase your curator level.
          </p>
          <Link
            href="/discover"
            className="mt-6 inline-flex items-center rounded-lg border border-[#2EE59D]/60 bg-[#1E8A63]/35 px-5 py-2 text-xs font-semibold tracking-[0.12em] text-[#E6EFEF] uppercase transition-all hover:border-[#2EE59D] hover:bg-[#1E8A63]/60"
          >
            Explore Films
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {sorted.map(({ movie }, idx) => (
            <MovieCard key={movie.id} movie={movie} toneIndex={idx} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function LibraryPage({ searchParams }: LibraryPageProps) {
  return (
    <div className="pb-10">
      <Suspense fallback={<GridSkeleton />}>
        <LibraryContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
