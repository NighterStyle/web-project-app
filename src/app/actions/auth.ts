'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export interface AuthActionState {
  error: string | null
  message: string | null
}

function getSafeRedirectPath(rawNext: FormDataEntryValue | null): string {
  if (typeof rawNext !== 'string') return '/'
  if (!rawNext.startsWith('/') || rawNext.startsWith('//')) return '/'
  return rawNext
}

export async function signIn(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const nextPath = getSafeRedirectPath(formData.get('next'))

  if (!email || !password) {
    return { error: 'Please enter both your email and password.', message: null }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return { error: error.message, message: null }
  }

  revalidatePath('/', 'layout')
  redirect(nextPath)
}

export async function signUp(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const username = String(formData.get('username') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const nextPath = getSafeRedirectPath(formData.get('next'))

  if (!email || !password) {
    return { error: 'Email and password are required.', message: null }
  }

  if (password.length < 6) {
    return {
      error: 'Password must be at least 6 characters long.',
      message: null,
    }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: username ? { username } : undefined,
    },
  })

  if (error) {
    return { error: error.message, message: null }
  }

  if (!data.session) {
    return {
      error: null,
      message: 'Account created! Check your email to confirm your address before signing in.',
    }
  }

  revalidatePath('/', 'layout')
  redirect(nextPath)
}

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/login')
}
