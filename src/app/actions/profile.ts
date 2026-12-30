'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export interface UpdateProfileInput {
  username: string
  /**
   * - `undefined`: keep existing avatar_url unchanged
   * - `null`: remove avatar (reset to default icon)
   * - `string`: validated base64 data URL of a resized raster image
   */
  avatar?: string | null
}

export interface UpdateProfileResult {
  error: string | null
  authRequired?: boolean
  data?: {
    username: string
    avatar_url: string | null
  }
}

const USERNAME_REGEX = /^[a-zA-Z0-9._-]{2,30}$/
const AVATAR_DATA_URL_REGEX =
  /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/
const MAX_AVATAR_BYTES = 150 * 1024

function validateAvatarDataUrl(raw: string): {
  value: string | null
  error: string | null
} {
  const match = AVATAR_DATA_URL_REGEX.exec(raw)
  if (!match) {
    return {
      value: null,
      error: 'Unsupported image format. Please upload a PNG, JPG, or WebP photo.',
    }
  }

  const base64Payload = match[2]
  const padding = base64Payload.endsWith('==')
    ? 2
    : base64Payload.endsWith('=')
      ? 1
      : 0
  const decodedBytes = Math.floor((base64Payload.length * 3) / 4) - padding

  if (decodedBytes <= 0 || decodedBytes > MAX_AVATAR_BYTES) {
    return {
      value: null,
      error: 'Processed image is too large. Please try a different photo.',
    }
  }

  return { value: raw, error: null }
}

export async function updateProfile(
  input: UpdateProfileInput
): Promise<UpdateProfileResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      error: 'Please sign in to edit your profile.',
      authRequired: true,
    }
  }

  const trimmedUsername = input.username.trim()
  if (!USERNAME_REGEX.test(trimmedUsername)) {
    return {
      error:
        'Username must be 2–30 characters and contain only letters, numbers, dots (.), underscores (_), or hyphens (-).',
    }
  }

  let hasAvatarChange = false
  let resolvedAvatarUrl: string | null = null

  if (input.avatar !== undefined) {
    hasAvatarChange = true
    if (input.avatar === null) {
      resolvedAvatarUrl = null
    } else {
      const avatarCheck = validateAvatarDataUrl(input.avatar)
      if (avatarCheck.error) {
        return { error: avatarCheck.error }
      }
      resolvedAvatarUrl = avatarCheck.value
    }
  }

  const updatePayload: { username: string; avatar_url?: string | null } = {
    username: trimmedUsername,
  }
  if (hasAvatarChange) {
    updatePayload.avatar_url = resolvedAvatarUrl
  }

  const { data: updated, error: updateError } = await supabase
    .from('profiles')
    .update(updatePayload)
    .eq('id', user.id)
    .select('username, avatar_url')
    .maybeSingle()

  if (updateError) {
    if (updateError.code === '23505') {
      return {
        error: 'That username is already taken. Please choose another.',
      }
    }
    return { error: updateError.message }
  }

  if (updated) {
    revalidatePath('/', 'layout')
    revalidatePath('/profile')
    revalidatePath('/profile/edit')
    return {
      error: null,
      data: {
        username: updated.username ?? trimmedUsername,
        avatar_url: updated.avatar_url,
      },
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      username: trimmedUsername,
      avatar_url: hasAvatarChange ? resolvedAvatarUrl : null,
      role: 'user',
    })
    .select('username, avatar_url')
    .single()

  if (insertError) {
    if (insertError.code === '23505') {
      return {
        error: 'That username is already taken. Please choose another.',
      }
    }
    return { error: insertError.message }
  }

  revalidatePath('/', 'layout')
  revalidatePath('/profile')
  revalidatePath('/profile/edit')
  return {
    error: null,
    data: {
      username: inserted.username ?? trimmedUsername,
      avatar_url: inserted.avatar_url,
    },
  }
}
