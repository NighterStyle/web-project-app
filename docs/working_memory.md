# Working Memory & Session State

## Stare Curenta
- **Aplicatie**: Reelwatch (`main`, sincronizat cu `origin/main`).
- **Schema**: `profiles`, `user_movies`, `featured_override` (RLS activat pe toate).
- **Verificare**: `npx tsc --noEmit` si `npm run lint` trec fara erori.

## Modificari recente
- **Fix prerender Next.js 16 pe `/` si `/discover`**: adaugat `await connection()` in `src/app/page.tsx` (`DashboardContent`) si in afara blocurilor `try/catch` din `src/lib/recommendations.ts` (`getFeaturedHeroOverride`, `getPersonalizedRecommendations`), pentru ca `@supabase/auth-js` apeleaza `Date.now()` in `getUser()`.
- **Watchlist stabil**:
  - `getUserCollectionMovies()` din `src/lib/user-movies.ts` accepta `orderBy: 'stable'` (`tmdb_id ASC` in loc de `updated_at DESC`), ca filmele sa nu mai sara pe prima pozitie cand apesi `WATCHING`.
  - Creat `src/components/WatchlistGrid.tsx`: actualizare in-place pentru `watching` / `watchlist` fara `router.refresh()`, rollback izolat per card la eroare, fade-out (`opacity-0 scale-95`, 220ms) cand marchezi un film ca `watched`.
  - `src/components/MovieCard.tsx` primeste optional `onStatusChange` si `isExiting`.
- **Sortare client-side (`/watchlist` si `/library`)**:
  - Creat `src/components/WatchlistSortMenu.tsx` (dropdown custom reutilizabil, generic, inchidere pe click in afara / `Escape`).
  - `/watchlist`: `Date Added` (`created_at` DESC, tie-breaker `tmdb_id` ASC — fara `updated_at`), `Rating (Highest)` (TMDB), `Release Date (Newest)`.
  - `/library`: mutat pe `src/components/LibraryGrid.tsx` cu `useMemo` si optiunile `Date Added`, `My Rating (Highest)`, `TMDB Rating (Highest)`, `Release Date (Newest)`.
  - Adaugat `tmdbRating` si `createdAt` in `CollectionMovieItem` si `created_at` in `supabase/schema.sql` / `src/types/database.ts`. Daca tabela live din Supabase nu are inca `created_at`, aplicatia cade in siguranta pe `tmdb_id ASC`.
- **Buton back contextual pe `/movie/[id]`**:
  - `src/components/MovieCard.tsx` adauga `?from=library|watchlist|discover` in functie de ruta curenta (pe `/` nu pune query param).
  - `src/app/movie/[id]/page.tsx` valideaza `from` printr-un map strict si afiseaza `BACK TO LIBRARY`, `BACK TO WATCHLIST`, `BACK TO DISCOVER` sau `BACK TO DASHBOARD`.

## De retinut / next
- Migrare optionala in Supabase SQL Editor daca nu e rulata deja:
  `alter table public.user_movies add column if not exists created_at timestamptz not null default now();`
- Edit profile (`username`, `avatar_url`), ruta `/auth/callback` (daca se activeaza email confirm / OAuth) si recenzii text pe `user_movies`.
