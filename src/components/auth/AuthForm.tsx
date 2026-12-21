'use client'

import { useActionState, useState } from 'react'
import {
  EnvelopeIcon,
  LockClosedIcon,
  UserIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline'
import { signIn, signUp, type AuthActionState } from '@/app/actions/auth'
import { cn } from '@/lib/utils'

export interface AuthFormProps {
  nextPath?: string
}

const initialState: AuthActionState = {
  error: null,
  message: null,
}

export function AuthForm({ nextPath = '/' }: AuthFormProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [signInState, signInAction, isSignInPending] = useActionState(
    signIn,
    initialState
  )
  const [signUpState, signUpAction, isSignUpPending] = useActionState(
    signUp,
    initialState
  )

  const activeState = mode === 'signin' ? signInState : signUpState
  const isPending = mode === 'signin' ? isSignInPending : isSignUpPending
  const formAction = mode === 'signin' ? signInAction : signUpAction

  return (
    <div className="w-full max-w-md rounded-xl border border-[#223638] bg-[#142123]/95 p-7 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-md sm:p-8">
      <div className="mb-6 text-center">
        <p className="text-[10px] font-medium tracking-[0.22em] text-[#2EE59D] uppercase">
          Member Access
        </p>
        <h1 className="font-display mt-2 text-2xl font-semibold tracking-[0.12em] text-[#E6EFEF]">
          {mode === 'signin' ? 'ENTER THE ARCHIVE' : 'CREATE DOSSIER'}
        </h1>
        <p className="mt-2 text-xs text-[#8FA5A6]">
          {mode === 'signin'
            ? 'Sign in to sync your watchlist, ratings, and curator rank.'
            : 'Join Reelwatch to track films and build your personal noir archive.'}
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="mb-6 grid grid-cols-2 rounded-lg border border-[#223638] bg-[#0D1617] p-1">
        <button
          type="button"
          onClick={() => setMode('signin')}
          className={cn(
            'rounded-md py-2 text-xs font-medium tracking-[0.1em] uppercase transition-all',
            mode === 'signin'
              ? 'bg-[#142123] text-[#2EE59D] shadow-[0_0_12px_-4px_rgba(46,229,157,0.45)]'
              : 'text-[#8FA5A6] hover:text-[#E6EFEF]'
          )}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => setMode('signup')}
          className={cn(
            'rounded-md py-2 text-xs font-medium tracking-[0.1em] uppercase transition-all',
            mode === 'signup'
              ? 'bg-[#142123] text-[#2EE59D] shadow-[0_0_12px_-4px_rgba(46,229,157,0.45)]'
              : 'text-[#8FA5A6] hover:text-[#E6EFEF]'
          )}
        >
          Sign Up
        </button>
      </div>

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="next" value={nextPath} />

        {mode === 'signup' && (
          <div className="space-y-1.5">
            <label
              htmlFor="username"
              className="block text-[11px] font-medium tracking-[0.1em] text-[#8FA5A6] uppercase"
            >
              Username
            </label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8FA5A6]" />
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                placeholder="NoirCurator"
                className="h-10 w-full rounded-lg border border-[#223638] bg-[#0D1617] pr-3.5 pl-10 text-sm text-[#E6EFEF] placeholder:text-[#8FA5A6]/60 transition-colors focus:border-[#2EE59D] focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-[11px] font-medium tracking-[0.1em] text-[#8FA5A6] uppercase"
          >
            Email
          </label>
          <div className="relative">
            <EnvelopeIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8FA5A6]" />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="detective@reelwatch.app"
              className="h-10 w-full rounded-lg border border-[#223638] bg-[#0D1617] pr-3.5 pl-10 text-sm text-[#E6EFEF] placeholder:text-[#8FA5A6]/60 transition-colors focus:border-[#2EE59D] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="password"
            className="block text-[11px] font-medium tracking-[0.1em] text-[#8FA5A6] uppercase"
          >
            Password
          </label>
          <div className="relative">
            <LockClosedIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8FA5A6]" />
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              placeholder="••••••••"
              className="h-10 w-full rounded-lg border border-[#223638] bg-[#0D1617] pr-3.5 pl-10 text-sm text-[#E6EFEF] placeholder:text-[#8FA5A6]/60 transition-colors focus:border-[#2EE59D] focus:outline-none"
            />
          </div>
        </div>

        {activeState.error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-300"
          >
            <ExclamationCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{activeState.error}</span>
          </div>
        )}

        {activeState.message && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-[#2EE59D]/30 bg-[#1E8A63]/15 px-3 py-2.5 text-xs text-[#2EE59D]"
          >
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{activeState.message}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="mt-2 flex h-10 w-full items-center justify-center rounded-lg border border-[#2EE59D]/70 bg-[#1E8A63]/40 text-xs font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase transition-all duration-300 hover:border-[#2EE59D] hover:bg-[#1E8A63]/65 hover:text-white hover:shadow-[0_0_20px_-5px_rgba(46,229,157,0.5)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending
            ? mode === 'signin'
              ? 'Signing in...'
              : 'Creating account...'
            : mode === 'signin'
              ? 'Sign In'
              : 'Create Account'}
        </button>
      </form>
    </div>
  )
}

export default AuthForm
