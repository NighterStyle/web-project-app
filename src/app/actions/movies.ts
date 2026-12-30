'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { UserMovie, UserMovieStatus } from '@/types/database'

export interface MovieActionResult {
  error: string | null
  authRequired?: boolean
  data?: UserMovie | null
}

function revalidateMovieViews(tmdbId: number) {
  revalidatePath('/', 'layout')
  revalidatePath(`/movie/${tmdbId}`)
  revalidatePath('/watchlist')
  revalidatePath('/library')
  revalidatePath('/profile')
}

async function getAuthenticatedUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

export async function setMovieStatus(
  tmdbId: number,
  status: UserMovieStatus
): Promise<MovieActionResult> {
  if (!Number.isFinite(tmdbId) || tmdbId <= 0) {
    return { error: 'Invalid movie ID.' }
  }

  const { supabase, user } = await getAuthenticatedUser()
  if (!user) {
    return { error: 'Please sign in to track films.', authRequired: true }
  }

  const { data, error } = await supabase
    .from('user_movies')
    .upsert(
      {
        user_id: user.id,
        tmdb_id: tmdbId,
        status,
      },
      { onConflict: 'user_id,tmdb_id' }
    )
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }

  revalidateMovieViews(tmdbId)
  return { error: null, data }
}

export async function toggleMovieLike(
  tmdbId: number,
  liked: boolean
): Promise<MovieActionResult> {
  if (!Number.isFinite(tmdbId) || tmdbId <= 0) {
    return { error: 'Invalid movie ID.' }
  }

  const { supabase, user } = await getAuthenticatedUser()
  if (!user) {
    return { error: 'Please sign in to like films.', authRequired: true }
  }

  const { data: existing } = await supabase
    .from('user_movies')
    .select('id')
    .eq('user_id', user.id)
    .eq('tmdb_id', tmdbId)
    .maybeSingle()

  const query = existing
    ? supabase
        .from('user_movies')
        .update({ liked })
        .eq('user_id', user.id)
        .eq('tmdb_id', tmdbId)
    : supabase.from('user_movies').insert({
        user_id: user.id,
        tmdb_id: tmdbId,
        liked,
      })

  const { data, error } = await query.select().single()

  if (error) {
    return { error: error.message }
  }

  revalidateMovieViews(tmdbId)
  return { error: null, data }
}

export async function setMovieRating(
  tmdbId: number,
  rating: number | null
): Promise<MovieActionResult> {
  if (!Number.isFinite(tmdbId) || tmdbId <= 0) {
    return { error: 'Invalid movie ID.' }
  }

  if (
    rating !== null &&
    (!Number.isInteger(rating) || rating < 1 || rating > 5)
  ) {
    return { error: 'Rating must be between 1 and 5.' }
  }

  const { supabase, user } = await getAuthenticatedUser()
  if (!user) {
    return { error: 'Please sign in to rate films.', authRequired: true }
  }

  const { data: existing } = await supabase
    .from('user_movies')
    .select('status')
    .eq('user_id', user.id)
    .eq('tmdb_id', tmdbId)
    .maybeSingle()

  const { data, error } = await supabase
    .from('user_movies')
    .upsert(
      {
        user_id: user.id,
        tmdb_id: tmdbId,
        status: existing?.status ?? 'watched',
        user_rating: rating,
      },
      { onConflict: 'user_id,tmdb_id' }
    )
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }

  revalidateMovieViews(tmdbId)
  return { error: null, data }
}

export async function removeMovieTracking(
  tmdbId: number
): Promise<MovieActionResult> {
  if (!Number.isFinite(tmdbId) || tmdbId <= 0) {
    return { error: 'Invalid movie ID.' }
  }

  const { supabase, user } = await getAuthenticatedUser()
  if (!user) {
    return { error: 'Please sign in first.', authRequired: true }
  }

  const { error } = await supabase
    .from('user_movies')
    .delete()
    .eq('user_id', user.id)
    .eq('tmdb_id', tmdbId)

  if (error) {
    return { error: error.message }
  }

  revalidateMovieViews(tmdbId)
  return { error: null, data: null }
}
