'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { MovieReview } from '@/types/database'

export interface ReviewActionResult {
  error: string | null
  authRequired?: boolean
  data?: MovieReview | null
}

const MAX_REVIEW_LENGTH = 1500

async function getAuthenticatedUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

export async function upsertMovieReview(
  tmdbId: number,
  body: string,
  rating: number | null
): Promise<ReviewActionResult> {
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
    return { error: 'Invalid movie ID.' }
  }

  const trimmedBody = body.trim()
  if (trimmedBody.length === 0) {
    return { error: 'Please write a short review before posting.' }
  }
  if (trimmedBody.length > MAX_REVIEW_LENGTH) {
    return {
      error: `Review must be ${MAX_REVIEW_LENGTH} characters or fewer.`,
    }
  }

  if (
    rating !== null &&
    (!Number.isInteger(rating) || rating < 1 || rating > 10)
  ) {
    return { error: 'Rating must be an integer between 1 and 10.' }
  }

  const { supabase, user } = await getAuthenticatedUser()
  if (!user) {
    return { error: 'Please sign in to post a review.', authRequired: true }
  }

  const { data, error } = await supabase
    .from('movie_reviews')
    .upsert(
      {
        user_id: user.id,
        tmdb_id: tmdbId,
        body: trimmedBody,
        rating,
      },
      { onConflict: 'user_id,tmdb_id' }
    )
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }

  if (rating !== null) {
    const { data: existing } = await supabase
      .from('user_movies')
      .select('status')
      .eq('user_id', user.id)
      .eq('tmdb_id', tmdbId)
      .maybeSingle()

    await supabase.from('user_movies').upsert(
      {
        user_id: user.id,
        tmdb_id: tmdbId,
        status: existing?.status ?? 'watched',
        user_rating: rating,
      },
      { onConflict: 'user_id,tmdb_id' }
    )
  }

  revalidatePath(`/movie/${tmdbId}`)
  revalidatePath('/library')
  return { error: null, data }
}

export async function deleteMovieReview(
  tmdbId: number
): Promise<ReviewActionResult> {
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
    return { error: 'Invalid movie ID.' }
  }

  const { supabase, user } = await getAuthenticatedUser()
  if (!user) {
    return { error: 'Please sign in first.', authRequired: true }
  }

  const { error } = await supabase
    .from('movie_reviews')
    .delete()
    .eq('user_id', user.id)
    .eq('tmdb_id', tmdbId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/movie/${tmdbId}`)
  return { error: null, data: null }
}
