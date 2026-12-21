'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { searchTmdbMovies } from '@/lib/tmdb'
import type { ProfileRole } from '@/types/database'
import type { Movie } from '@/types/movie'

export interface AdminActionResult {
  error: string | null
}

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { supabase, user: null, isAdmin: false }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  return {
    supabase,
    user,
    isAdmin: profile?.role === 'admin',
  }
}

export async function searchMoviesForHero(query: string): Promise<{
  error: string | null
  movies: Movie[]
}> {
  const { isAdmin } = await requireAdmin()
  if (!isAdmin) {
    return { error: 'Admin access required.', movies: [] }
  }

  const trimmed = query.trim()
  if (!trimmed) {
    return { error: null, movies: [] }
  }

  const results = await searchTmdbMovies(trimmed)
  return { error: null, movies: results.slice(0, 8) }
}

export async function setFeaturedHero(
  tmdbId: number
): Promise<AdminActionResult> {
  if (!Number.isFinite(tmdbId) || tmdbId <= 0) {
    return { error: 'Invalid TMDB movie ID.' }
  }

  const { supabase, user, isAdmin } = await requireAdmin()
  if (!user || !isAdmin) {
    return { error: 'Admin access required.' }
  }

  const { error } = await supabase
    .from('featured_override')
    .upsert(
      {
        id: 1,
        tmdb_id: tmdbId,
        updated_by: user.id,
      },
      { onConflict: 'id' }
    )

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  revalidatePath('/admin')
  return { error: null }
}

export async function clearFeaturedHero(): Promise<AdminActionResult> {
  const { supabase, user, isAdmin } = await requireAdmin()
  if (!user || !isAdmin) {
    return { error: 'Admin access required.' }
  }

  const { error } = await supabase
    .from('featured_override')
    .delete()
    .eq('id', 1)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  revalidatePath('/admin')
  return { error: null }
}

export async function updateUserRole(
  targetUserId: string,
  nextRole: ProfileRole
): Promise<AdminActionResult> {
  if (!targetUserId || (nextRole !== 'user' && nextRole !== 'admin')) {
    return { error: 'Invalid role update request.' }
  }

  const { supabase, user, isAdmin } = await requireAdmin()
  if (!user || !isAdmin) {
    return { error: 'Admin access required.' }
  }

  if (targetUserId === user.id && nextRole !== 'admin') {
    return { error: 'You cannot remove your own admin privileges.' }
  }

  const { error } = await supabase
    .from('profiles')
    .update({ role: nextRole })
    .eq('id', targetUserId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/admin')
  revalidatePath('/profile')
  return { error: null }
}
