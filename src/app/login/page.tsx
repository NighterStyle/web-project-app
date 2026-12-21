import { Suspense } from 'react'
import { AuthForm } from '@/components/auth/AuthForm'

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const nextPath =
    typeof params.next === 'string' &&
    params.next.startsWith('/') &&
    !params.next.startsWith('//')
      ? params.next
      : '/'

  return <AuthForm nextPath={nextPath} />
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <div className="relative flex min-h-[calc(100vh-140px)] items-center justify-center px-2 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[380px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(46,229,157,0.12)_0%,transparent_70%)] blur-2xl"
      />
      <div className="relative z-10 flex w-full justify-center">
        <Suspense
          fallback={
            <div className="h-[430px] w-full max-w-md animate-pulse rounded-xl border border-[#223638] bg-[#142123]/70" />
          }
        >
          <LoginContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  )
}
