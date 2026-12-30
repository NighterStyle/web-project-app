# Working Memory & Session State

## Stare Curenta
- **Aplicatie**: Reelwatch (`main`, sincronizat cu `origin/main` la `c9a328a`, care include PR #1, PR #2 si PR #3 merge-uite).
- **Next.js**: `16.5.3` (upgradat de la `16.4.3` in PR #1).
- **Schema**: `profiles`, `user_movies`, `featured_override`, `movie_reviews` (RLS activat pe toate) + RPC `get_movie_reviews(p_tmdb_id)`.
- **Verificare**: PR #2 a trecut `npx tsc --noEmit`, `npm run lint` si `npm run build` (+ smoke test `next start`); PR #3 a trecut `npx tsc --noEmit && npm run lint` (0 erori, 0 warning-uri).

## Modificari recente
- **PR #1 — Upgrade Next.js (`chore/next-upgrade-16.5.3`, merge `d08de79`)**:
  - Upgrade Next.js de la `16.4.3` la `16.5.3` pentru security advisory.
- **PR #2 — Ruta dedicata `/search` si simplificare `/discover` (`feat/dedicated-search-route`, merge `ea377b9`)**:
  - Creat `src/app/search/page.tsx` (`◐ Partial Prerender`, `await connection()`, empty prompt fara query, formular mobil `sm:hidden` GET, rezultate cu tracking).
  - `src/components/Navbar.tsx`: `NavbarSearch` invelit in `<Suspense>`, ruteaza direct catre `/search?q=...` (debounce 300ms), se sincronizeaza cu URL-ul pe `/search` si nu mai evidentiaza tab-ul `DISCOVER`.
  - `src/app/discover/page.tsx` si `src/components/DiscoverControls.tsx`: pastrate doar filtrele Genre, Year, Sort + Reset (eliminat input-ul de search si butonul `APPLY`); linkurile vechi `/discover?q=...` fac redirect `307` catre `/search?q=...`.
  - `src/components/MovieCard.tsx` si `src/app/movie/[id]/page.tsx`: prop optional `searchQuery` care propaga `?from=search&q=...` pentru a afisa `BACK TO SEARCH` inapoi la interogarea exacta.
- **PR #3 — Recenzii compacte per film (`feat/movie-reviews`, merge `c9a328a`)**:
  - `supabase/schema.sql` si `src/types/database.ts`: adaugat tabela `public.movie_reviews` (`unique (user_id, tmdb_id)`, `body` 1–1500 caractere, `rating` optional 1–10), index `idx_movie_reviews_tmdb_created`, trigger `trg_movie_reviews_updated_at`, RLS policies (`select` public, `insert/update` proprii, `delete` propriu sau admin) si RPC `public.get_movie_reviews(p_tmdb_id)` (`security definer`) pentru afisarea `username`/`avatar_url`.
  - `src/lib/reviews.ts`: helper server `getMovieReviews(tmdbId)` care apeleaza RPC-ul si cade in siguranta pe `[]` daca migrarea nu e aplicata.
  - `src/app/actions/reviews.ts`: server actions `upsertMovieReview` si `deleteMovieReview` cu validari, auth check, sincronizare `user_movies.user_rating` cand se trimite rating (implicit status `'watched'` daca filmul nu era urmarit) si `revalidatePath`.
  - `src/components/MovieReviews.tsx`: sectiune compacta sub **Top Cast** pe `/movie/[id]` — afiseaza max 3 recenzii (`Show all`), toggle `Read more` la >240 caractere sau >4 linii, composer inline colapsat implicit.
  - `src/app/movie/[id]/page.tsx`: link ancora `#reviews` in hero metadata (`N Reviews` / `Write a review`) si fetch paralel cu `user_movies` prin `Promise.all`.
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
  - `src/components/MovieCard.tsx` adauga `?from=library|watchlist|discover|search` in functie de ruta curenta (pe `/` nu pune query param; din `/search` adauga si `&q=...`).
  - `src/app/movie/[id]/page.tsx` valideaza `from` printr-un map strict si afiseaza `BACK TO LIBRARY`, `BACK TO WATCHLIST`, `BACK TO DISCOVER`, `BACK TO SEARCH` sau `BACK TO DASHBOARD`.

## De retinut / next
- **TODO list complet (cerinte scoala + backlog)**: vezi [`docs/todo.md`](file:///Users/cristian/web-project-app/docs/todo.md) (include #5 mobile nav, #7 `README.md`, scala rating 1–5 vs 1–10, migrari Supabase, git commits, code walkthrough).
- **Working tree local**: modificari necomise in `AGENTS.md` (bloc `nextjs-agent-upgrade`), `package-lock.json` (actualizari tranzitive/dev) si fisierul untracked `image.png`.
- **Migrari Supabase SQL Editor** (daca nu sunt rulate deja in baza live):
  - `movie_reviews`, trigger-ul, RLS policies si functia `get_movie_reviews(integer)` din `supabase/schema.sql`.
  - `alter table public.user_movies add column if not exists created_at timestamptz not null default now();`
- Edit profile (`username`, `avatar_url`) si ruta `/auth/callback` (daca se activeaza email confirm / OAuth).
