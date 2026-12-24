import { createClient } from '@/lib/supabase/server'
import { getMovieDetails } from '@/lib/tmdb'
import type { Movie, TrackingStatus } from '@/types/movie'
import type { UserMovieStatus } from '@/types/database'

function mapStatusToCardStatus(status: UserMovieStatus): TrackingStatus {
  if (status === 'watched') return 'WATCHED'
  if (status === 'watching') return 'WATCHING'
  return 'QUEUED'
}

export interface CollectionMovieItem {
  movie: Movie
  userRating: number | null
  tmdbRating: number
  liked: boolean
  createdAt: string
  updatedAt: string
}

export async function getUserCollectionMovies(
  statuses: UserMovieStatus[],
  options: { orderBy?: 'updated' | 'stable' } = {}
): Promise<{
  isAuthenticated: boolean
  items: CollectionMovieItem[]
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { isAuthenticated: false, items: [] }
  }

  const baseQuery = supabase
    .from('user_movies')
    .select('*')
    .eq('user_id', user.id)
    .in('status', statuses)

  const { data: rows } =
    options.orderBy === 'stable'
      ? await baseQuery.order('tmdb_id', { ascending: true })
      : await baseQuery
          .order('updated_at', { ascending: false })
          .order('tmdb_id', { ascending: true })

  if (!rows?.length) {
    return { isAuthenticated: true, items: [] }
  }

  const hydrated = await Promise.all(
    rows.map(async (row) => {
      const details = await getMovieDetails(String(row.tmdb_id))
      if (!details) return null

      const cardStatus = mapStatusToCardStatus(row.status)
      const movie: Movie = {
        id: String(details.id),
        user_id: row.user_id,
        title: details.title,
        genre: details.genres[0] ?? 'Other',
        release_year: details.releaseYear,
        watched: row.status === 'watched',
        status: cardStatus,
        userStatus: row.status,
        liked: row.liked,
        rating: row.user_rating ?? details.rating,
        review: details.overview,
        poster_url: details.posterUrl,
        progress: row.status === 'watched' ? 100 : 0,
        created_at:
          options.orderBy === 'stable'
            ? (row.created_at ?? '')
            : (row.created_at ?? row.updated_at),
      }

      return {
        movie,
        userRating: row.user_rating,
        tmdbRating: details.rating,
        liked: row.liked,
        createdAt: row.created_at ?? '',
        updatedAt: row.updated_at,
      }
    })
  )

  return {
    isAuthenticated: true,
    items: hydrated.filter((item): item is CollectionMovieItem => item !== null),
  }
}

export async function applyUserTrackingToMovies(
  movies: Movie[]
): Promise<Movie[]> {
  const tmdbIds = Array.from(
    new Set(
      movies
        .map((m) => Number.parseInt(m.id, 10))
        .filter((id) => Number.isFinite(id) && id > 0)
    )
  )

  if (tmdbIds.length === 0) return movies

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return movies

  const { data: rows } = await supabase
    .from('user_movies')
    .select('tmdb_id, status, liked, user_rating')
    .eq('user_id', user.id)
    .in('tmdb_id', tmdbIds)

  if (!rows?.length) return movies

  const byId = new Map(rows.map((r) => [r.tmdb_id, r]))

  return movies.map((movie) => {
    const numId = Number.parseInt(movie.id, 10)
    const tracked = byId.get(numId)
    if (!tracked) return movie

    return {
      ...movie,
      watched: tracked.status === 'watched',
      status: mapStatusToCardStatus(tracked.status),
      userStatus: tracked.status,
      liked: tracked.liked,
      rating: tracked.user_rating ?? movie.rating,
      progress: tracked.status === 'watched' ? 100 : 0,
    }
  })
}
