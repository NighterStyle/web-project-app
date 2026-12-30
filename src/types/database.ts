export type ProfileRole = 'user' | 'admin'

export type UserMovieStatus = 'watchlist' | 'watching' | 'watched'

export type Profile = {
  id: string
  username: string | null
  avatar_url: string | null
  role: ProfileRole
  created_at: string
}

export type UserMovie = {
  id: string
  user_id: string
  tmdb_id: number
  status: UserMovieStatus
  liked: boolean
  user_rating: number | null
  created_at?: string
  updated_at: string
}

export type FeaturedOverride = {
  id: number
  tmdb_id: number
  updated_by: string | null
  updated_at: string
}

export type MovieReview = {
  id: string
  user_id: string
  tmdb_id: number
  rating: number | null
  body: string
  created_at: string
  updated_at: string
}

export type MovieReviewWithAuthor = MovieReview & {
  username: string | null
  avatar_url: string | null
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: {
          id: string
          username?: string | null
          avatar_url?: string | null
          role?: ProfileRole
          created_at?: string
        }
        Update: {
          username?: string | null
          avatar_url?: string | null
          role?: ProfileRole
          created_at?: string
        }
        Relationships: []
      }
      user_movies: {
        Row: UserMovie
        Insert: {
          id?: string
          user_id: string
          tmdb_id: number
          status?: UserMovieStatus
          liked?: boolean
          user_rating?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          status?: UserMovieStatus
          liked?: boolean
          user_rating?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'user_movies_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      featured_override: {
        Row: FeaturedOverride
        Insert: {
          id?: number
          tmdb_id: number
          updated_by?: string | null
          updated_at?: string
        }
        Update: {
          tmdb_id?: number
          updated_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'featured_override_updated_by_fkey'
            columns: ['updated_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      movie_reviews: {
        Row: MovieReview
        Insert: {
          id?: string
          user_id: string
          tmdb_id: number
          rating?: number | null
          body: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          rating?: number | null
          body?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'movie_reviews_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: Record<string, never>
    Functions: {
      is_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
      current_user_role: {
        Args: Record<string, never>
        Returns: ProfileRole | null
      }
      get_movie_reviews: {
        Args: {
          p_tmdb_id: number
        }
        Returns: MovieReviewWithAuthor[]
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
