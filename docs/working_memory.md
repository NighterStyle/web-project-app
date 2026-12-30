# Working Memory & Session State

## Stare Curenta
- **Aplicatie**: Reelwatch (branch `ui-improvements`, creat din `main` la `0cf75b4`, care include PR #1–#7 merge-uite).
- **Next.js**: `16.5.3` (upgradat de la `16.4.3` in PR #1).
- **Schema**: `profiles`, `user_movies`, `featured_override`, `movie_reviews` (RLS activat pe toate) + RPC `get_movie_reviews(p_tmdb_id)`. Rating-uri utilizator: `1–5` (`user_movies.user_rating`, `movie_reviews.rating`); rating-uri TMDB: `1–10`.
- **Verificare**: `npx tsc --noEmit`, `npm run lint` si `npm run build` (13/13 pagini) trec cu `0` erori; audit vizual desktop (`1280x800`) si mobil (`375x812`) facut in 2 runde de UI/UX Council (`7.10/10` → `8.17/10`), plus fix verificat cu screenshot pe cardurile mobile din `/watchlist`.

## Modificari recente
- **Branch `ui-improvements` — Audit UI/UX Deadlock Noir + fix butoane mobile `/watchlist`**:
  - **`src/components/MovieCard.tsx`**:
    - Eliminat culorile off-palette (`purple-*`, `border-white/15`, `text-zinc-200`) si aliniat la tokenii `#223638`, `#E6EFEF`, `#2EE59D` (`WATCHED`) si `#F5B942` (`WATCHING`).
    - Inlocuit bara `100%` cu badge-uri semantice `WATCHED` (emerald) / `WATCHING` (gold) peste un scrim jos (`h-14`); pastrat bara de progres doar pentru progres partial (`0 < p < 100`) in `#2EE59D`.
    - Adaugat rama inset subtila (`ring-1 ring-inset ring-[#E6EFEF]/10`), caption compact titlu/rating si controale vizibile pe touch (`[@media(hover:none)]`), cu badge-ul mutat sus-stanga pe ecrane tactile.
    - Fix clipping pe `/watchlist` mobil (`375px`): redus padding/gap (`p-2 sm:p-2.5`, `gap-1 sm:gap-1.5`), typography compact (`px-1 py-1.5 text-[9px] tracking-[0.03em] whitespace-nowrap`), ascuns iconitele sub `sm:` si aliniat butonul activ `Watching` la gold (`#F5B942`).
  - **`src/components/MovieRow.tsx`**: Eliminat `filter: blur()` per card din JS, limitat fade-ul opacitate/scala la carduri taiate (`visibilityRatio < 0.92`) si ingustat edge veils pe mobil (`w-8 sm:w-20 lg:w-28`, `backdrop-blur-[3px]`).
  - **`src/components/HeroBanner.tsx` & `src/app/page.tsx`**: Eliminat `max-w-[1120px]` pentru aliniere la margine cu `TRENDING NOW`, redus inaltimea/padding-ul (`min-h-[250px]` mobil / `295px` desktop), intarit scrim-ul mobil si eliminat `block` de pe `titleLine2` ca `line-clamp-2` sa functioneze (`sm:max-w-lg`).
  - **`src/app/movie/[id]/page.tsx`**: Adaugat `self-start` pe poster (eliminat spatiul gol sub poster pe desktop), compactat posterul/padding-ul pe mobil (`w-[148px] sm:w-[190px]`), `<h1>` uppercase, mutat linkul `#reviews` in `MovieActions` si imbunatatit fallback-ul cast fara poza (`from-[#142123] to-[#0D1617]`, `text-[#8FA5A6]/45`).
  - **`src/components/MovieActions.tsx`**: Emphasis primar pe `Watchlist` cand `status === null`, iconite solide pentru starea activa, eticheta `Rate this film` cand nu e evaluat, link `#reviews` aliniat la dreapta si grid **2×2** pe mobil (`grid-cols-2 sm:flex`, `p-4 sm:p-5`).
  - **`src/components/StarRating.tsx`**: Stele necompletate mai vizibile (`#5A7476`) cu tint gold la hover si focus ring emerald (`focus-visible:ring-[#2EE59D]/70`).
  - **`src/components/DiscoverControls.tsx`**: Toolbar `inline-flex w-fit` care inconjoara strans cele 3 filtre (fara spatiu gol).
  - **`src/app/discover/page.tsx` & `src/app/search/page.tsx`**: Uniformizat grid-urile desktop de la `lg:grid-cols-5` la `lg:grid-cols-6`.
  - **`src/components/WatchlistSortMenu.tsx`**: Aliniat tokenii cu `DiscoverControls` (`h-9 border-[#223638]`, meniu `bg-[#101B1D]`).
  - **`src/components/Navbar.tsx`**: Centrat avatarul mobil si pill-ul `LVL` (`h-9 w-9 sm:h-10 sm:w-10`, `-bottom-1.5` fara `pb-1.5`), adaugat `aria-current="page"` si focus rings pe desktop.
- **PR #7 — Fix prerender Next.js 16 (`bufixes`, merge `0cf75b4`)**:
  - Adaugat `await connection()` (`next/server`) in `src/lib/user-movies.ts`, `src/app/movie/[id]/page.tsx`, `src/app/profile/page.tsx` si `src/app/profile/edit/page.tsx` pentru a elimina eroarea `Date.now()` in `next dev`.
- **PR #6 — Edit Profile (`feat/edit-profile`, merge `9613034`)**:
  - Creat `src/app/profile/edit/page.tsx`, `src/app/actions/profile.ts` si `src/components/EditProfileForm.tsx`.
- **PR #5 — Aliniere scala rating 1–5 (`fix/rating-scale-alignment`, merge `05705f6`)**:
  - Aliniat rating-urile utilizatorului la `1–5`, pastrand scorurile TMDB etichetate `/ 10`.
- **PR #4 — Navbar responsive (`feat/mobile-responsive-navbar`, merge `2555bf1`)**:
  - Actualizat `src/components/Navbar.tsx` cu meniu hamburger pentru tableta si mobil.
- **PR #1–#3 (merge-uite in `main`)**: upgrade Next.js `16.5.3` (#1), ruta dedicata `/search` (#2), recenzii per film (#3), plus `README.md` (`e71fa71`).

## De retinut / next
- **TODO list complet**: vezi [`docs/todo.md`](file:///Users/cristian/web-project-app/docs/todo.md) — raman `Code walkthrough prep`, optional `/auth/callback` si 3 idei mici de polish UI.
- **Working tree local**: `package-lock.json` modificat (pre-existent) si fisierul untracked `image.png` — lasate neatinse (NU se includ in commit/PR).
- **Note QA netestate**: `/admin`, upload efectiv de fisier avatar, click `Sign Out`, rulare `next start`, si re-verificare console warning `Performance.measure` pe 404 dupa `await connection()`.
