import type { UserMovieStatus } from '@/types/database'

export type MovieGenre =
  | 'Action'
  | 'Drama'
  | 'Sci-Fi'
  | 'Comedy'
  | 'Thriller'
  | 'Horror'
  | 'Documentary'
  | 'Animation'
  | 'Noir'
  | 'Occult'
  | 'Other'

export type TrackingStatus = 'WATCHING' | 'WATCHED' | 'QUEUED'

export interface Movie {
  id: string
  user_id: string
  title: string
  director?: string | null
  genre: MovieGenre | string
  release_year?: number | null
  watched: boolean
  rating?: number | null
  review?: string | null
  poster_url?: string | null
  created_at: string
  status?: TrackingStatus
  userStatus?: UserMovieStatus | null
  liked?: boolean
  progress?: number | null
}

export type MovieFormData = Omit<Movie, 'id' | 'user_id' | 'created_at' | 'status' | 'userStatus' | 'liked' | 'progress'>
