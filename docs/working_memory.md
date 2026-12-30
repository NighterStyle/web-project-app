# Working Memory & Session State

## Stare Curenta
- **Aplicatie**: Reelwatch (`bufixes`, creat din `main` la `9613034`, care include PR #1–#6 merge-uite).
- **Next.js**: `16.5.3` (upgradat de la `16.4.3` in PR #1).
- **Schema**: `profiles`, `user_movies`, `featured_override`, `movie_reviews` (RLS activat pe toate) + RPC `get_movie_reviews(p_tmdb_id)`. Rating-uri utilizator: `1–5` (`user_movies.user_rating`, `movie_reviews.rating`); rating-uri TMDB: `1–10`.
- **Verificare**: `npx tsc --noEmit`, `npm run lint` si `npm run build` (13/13 pagini) trec cu `0` erori; live QA trecut pe desktop (`1280x800`), tableta (`700x900`) si mobil (`375x812`).

## Modificari recente
- **Branch `bufixes` — Fix prerender Next.js 16 (`await connection()`) + live QA**:
  - Adaugat `await connection()` (`next/server`) in `src/lib/user-movies.ts` (`getUserCollectionMovies`), `src/app/movie/[id]/page.tsx` (`MovieDetailContent`), `src/app/profile/page.tsx` (`ProfileContent`) si `src/app/profile/edit/page.tsx` (`EditProfileContent`).
  - Elimina eroarea `next dev` cu `Cache Components`: `Next.js encountered the unstable value Date.now() while prerendering.` pe `/watchlist`, `/library`, `/movie/[id]`, `/profile` si `/profile/edit`.
  - Verificat live in browser (fluxuri publice si autentificate, cautare, filtre, sortari, recenzii CRUD, validare/editare profil, 404-uri, open-redirect guard pe `/login?next=//evil.com`, responsive fara overflow orizontal). Toate datele de test au fost revertite.
- **PR #6 — Edit Profile (`feat/edit-profile`, merge `9613034`)**:
  - Creat `src/app/profile/edit/page.tsx`, `src/app/actions/profile.ts` si `src/components/EditProfileForm.tsx`.
  - Actualizare `username` (validare 2–30 caractere) si upload/eliminare avatar custom (crop patrat, max 5 MB), linkat din butonul `Edit Profile` pe `/profile`.
- **PR #5 — Aliniere scala rating 1–5 (`fix/rating-scale-alignment`, merge `05705f6`)**:
  - Aliniat rating-urile utilizatorului la `1–5` in `supabase/schema.sql`, `src/app/actions/movies.ts`, `src/app/actions/reviews.ts`, `src/app/movie/[id]/page.tsx`, `src/app/profile/page.tsx`, `src/components/MovieActions.tsx`, `src/components/MovieReviews.tsx`, `src/lib/recommendations.ts` si `src/lib/user-movies.ts`, pastrand scorurile TMDB clar etichetate ca `/ 10`.
- **PR #4 — Navbar responsive (`feat/mobile-responsive-navbar`, merge `2555bf1`)**:
  - Actualizat `src/components/Navbar.tsx` cu meniu hamburger pentru tableta (4 rute, fara search duplicat) si mobil (5 rute + iconita Search catre `/search`), inchidere pe click link, `Escape` si tap pe backdrop.
- **Docs — `README.md` (`e71fa71`)**:
  - Inlocuit template-ul `create-next-app` cu documentatia Reelwatch (#7 marcat done).
- **PR #1–#3 (anterioare, merge-uite in `main`)**:
  - PR #1 (`d08de79`): upgrade Next.js `16.4.3` → `16.5.3`.
  - PR #2 (`ea377b9`): ruta dedicata `/search`, simplificare `/discover`, redirect `/discover?q=...` → `/search?q=...`, back link `?from=search&q=...`.
  - PR #3 (`c9a328a`): recenzii compacte per film (`movie_reviews`, RPC `get_movie_reviews`, `src/lib/reviews.ts`, `src/app/actions/reviews.ts`, `src/components/MovieReviews.tsx`).
- **Fix prerender Next.js 16 (anterior)** pe `/`, `/discover`, `/search` si in `NavbarLoader` (`src/app/layout.tsx`), plus watchlist stabil (`WatchlistGrid.tsx`), sortare client-side (`LibraryGrid.tsx`, `WatchlistSortMenu.tsx`) si back link contextual pe `/movie/[id]`.

## De retinut / next
- **TODO list complet**: vezi [`docs/todo.md`](file:///Users/cristian/web-project-app/docs/todo.md) — mai raman doar `Code walkthrough prep` si optional `/auth/callback`.
- **Working tree local**: `package-lock.json` modificat (pre-existent) si fisierul untracked `image.png` — lasate neatinse.
- **Note QA netestate**: `/admin`, upload efectiv de fisier avatar, click `Sign Out`, rulare `next start`, si re-verificare console warning `Performance.measure` pe 404 (`/movie/not-a-number`, `/movie/999999999`) dupa adaugarea `await connection()`.
