import { createClient } from '@/lib/supabase/server'
import type { MovieReviewWithAuthor } from '@/types/database'

export async function getMovieReviews(
  tmdbId: number
): Promise<MovieReviewWithAuthor[]> {
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
    return []
  }

  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_movie_reviews', {
      p_tmdb_id: tmdbId,
    })

    if (error || !Array.isArray(data)) {
      return []
    }

    return data
  } catch {
    return []
  }
}
