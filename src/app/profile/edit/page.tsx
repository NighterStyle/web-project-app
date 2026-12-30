import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { EditProfileForm } from '@/components/EditProfileForm'
import { createClient } from '@/lib/supabase/server'

function EditProfileSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12" aria-busy="true">
      <div className="h-5 w-32 animate-pulse rounded bg-[#142123]/70" />
      <div className="h-96 w-full animate-pulse rounded-xl border border-[#223638] bg-[#142123]/70" />
    </div>
  )
}

async function EditProfileContent() {
  await connection()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?next=/profile/edit')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('username, avatar_url')
    .eq('id', user.id)
    .maybeSingle()

  const initialUsername =
    profile?.username?.trim() || user.email?.split('@')[0] || 'Curator'

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.1em] text-[#8FA5A6] uppercase transition-colors hover:text-[#2EE59D]"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            <span>Back to Profile</span>
          </Link>
          <h1 className="font-display text-2xl font-semibold tracking-[0.1em] text-[#E6EFEF] uppercase sm:text-3xl">
            Edit Profile
          </h1>
        </div>
      </div>

      <EditProfileForm
        initialUsername={initialUsername}
        initialAvatarUrl={profile?.avatar_url ?? null}
        email={user.email ?? null}
      />
    </div>
  )
}

export default function EditProfilePage() {
  return (
    <Suspense fallback={<EditProfileSkeleton />}>
      <EditProfileContent />
    </Suspense>
  )
}
