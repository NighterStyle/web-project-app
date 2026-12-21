import { Suspense } from 'react'
import type { Metadata } from 'next'
import { connection } from 'next/server'
import { Cinzel, Inter } from 'next/font/google'
import { Navbar, type NavbarUser } from '@/components/Navbar'
import { computeProgression } from '@/lib/progression'
import { createClient } from '@/lib/supabase/server'
import './globals.css'

const cinzel = Cinzel({
  variable: '--font-cinzel',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
})

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
})

export const metadata: Metadata = {
  title: 'REELWATCH — Noir Movie Watchlist & Reviews',
  description: 'Track, rate and curate films in a Deadlock-inspired noir archive.',
}

async function NavbarLoader() {
  await connection()
  let navUser: NavbarUser | null = null

  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      const [{ data: profile }, { count: watchedCount }] = await Promise.all([
        supabase
          .from('profiles')
          .select('username, avatar_url')
          .eq('id', user.id)
          .maybeSingle(),
        supabase
          .from('user_movies')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('status', 'watched'),
      ])

      const progression = computeProgression(watchedCount ?? 0)
      navUser = {
        username:
          profile?.username?.trim() ||
          user.email?.split('@')[0] ||
          'Curator',
        avatarUrl: profile?.avatar_url ?? null,
        level: progression.level,
        rank: progression.rank,
      }
    }
  } catch {
    navUser = null
  }

  return <Navbar user={navUser} />
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${cinzel.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-screen bg-[#0D1617] font-sans text-[#E6EFEF] antialiased selection:bg-[#2EE59D]/20 selection:text-[#2EE59D]">
        <div className="relative flex min-h-screen flex-col">
          <Suspense fallback={<Navbar user={null} />}>
            <NavbarLoader />
          </Suspense>
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-6 sm:px-8 lg:px-10">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
