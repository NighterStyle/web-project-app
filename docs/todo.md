# Project TODO List (School Requirements & Backlog)

> Source of truth for remaining tasks on **Reelwatch** (Course App #6: Movie Watchlist & Review App).
> Keep this file updated as items are completed.

## High Priority — Course Requirements

- [x] **#5 Mobile responsive navigation (`src/components/Navbar.tsx`)**
  - Currently nav links (`DASHBOARD`, `WATCHLIST`, `LIBRARY`, `DISCOVER`) use `hidden md:flex` and the search input uses `hidden sm:block`.
  - Add a mobile menu (hamburger drawer or compact bottom bar) so phone users (`< md`) can navigate between all main routes and access `/search`.
  - Verify layout on both laptop and phone viewports.

- [x] **#7 Replace boilerplate `README.md`**
  - Currently `README.md` is still the default `create-next-app` template.
  - Document: what Reelwatch does, main features, tech stack (Next.js 16.5.3, React 19, Tailwind CSS v4, Supabase, TMDB API), required `.env.local` variables (Supabase URL/anon key + TMDB API key), local setup/run commands (`npm install`, `npm run dev`, `npm run build`, `npm run lint`), and Supabase schema setup (`supabase/schema.sql`).

- [x] **Rating scale alignment: 1–5 vs 1–10**
  - Course spec for App #6 asks for a rating from **1 to 5** ("notă de la 1 la 5").
  - Aligned in PR #5 (`05705f6`): user ratings across UI, server actions, and `supabase/schema.sql` use **1–5**, while TMDB scores remain clearly labeled as `/ 10`.

## Operational & Submission Checklist

- [x] **Apply Supabase live migrations (`supabase/schema.sql`)**
  - Run in the Supabase SQL Editor if not already applied:
    - `public.movie_reviews` table, `idx_movie_reviews_tmdb_created` index, `trg_movie_reviews_updated_at` trigger, RLS policies, and `public.get_movie_reviews(integer)` RPC.
    - `alter table public.user_movies add column if not exists created_at timestamptz not null default now();`
  - Test creating, editing, and deleting a review after a full page reload to confirm persistence.

- [x] **Git commits per team member**
  - Current `git shortlog -sn --all` shows `28 T3 Code`, `7 NighterStyle`, `5 Cristian Schiopu`.
  - If this is a team project, ensure every team member has meaningful commits in the repository.

- [ ] **Code walkthrough prep**
  - Ensure every team member can explain key parts of the codebase: `src/proxy.ts`, Server Actions (`src/app/actions/*`), TMDB client (`src/lib/tmdb.ts`), reviews RPC (`src/lib/reviews.ts`), and Supabase RLS policies (`supabase/schema.sql`).

## Backlog / Nice-to-Have

- [x] **Redesign Edit Profile page**
  - Change the **Edit Profile** entry point from a tab (`OVERVIEW` / `EDIT PROFILE`) to a proper button.
  - Remove/replace the nonsensical `AVATAR URL` text input (`https://example.com/avatar.jpg` placeholder).
  - Support uploading a custom profile picture directly instead of pasting an external image URL.
- [x] Edit profile page (`username`, `avatar_url`).
- [ ] Add `/auth/callback` route if email confirmation or OAuth is enabled in Supabase.
- [ ] Optional desktop poster captions on `/search` (compact title + year below posters where similar sequel titles appear side-by-side).
- [ ] Re-evaluate whether `highlightFirst` on `/` (`TRENDING NOW`) should stay always-on or trigger only on hover/focus.
- [ ] Add lightweight client-side status filter pills (`All` / `Watching` / `Queued`) next to `WatchlistSortMenu` on `/watchlist`.
