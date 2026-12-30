# Architecture & Tech Stack

## Aplicația
**Reelwatch** — aplicație Watchlist & Movie Review alimentată de TMDB și Supabase.

### Funcționalități Principale
1. **Dashboard (`/`) & Hero Override**: Hero banner dinamic (`featured_override`), carusele cu filme urmărite și recomandări personalizate.
2. **Discover (`/discover`)**: Recomandări (Taste Engine) și filtrare catalog TMDB după **Genre**, **Year** și **Sort** (fără search bar; `/discover?q=...` face redirect la `/search?q=...`).
3. **Search (`/search`)**: Rută dedicată pentru căutarea filmelor după titlu (`searchTmdbMovies`), conectată direct la bara de căutare din Navbar (și formular mobil `sm:hidden`).
4. **Watchlist (`/watchlist`) & Library (`/library`)**: Gestionare status (`watchlist`, `watching`, `watched`), rating propriu (1–5; TMDB rămâne 1–10) și sortare client-side.
5. **Detaliu Film & Recenzii (`/movie/[id]`)**: Detalii TMDB, acțiuni de tracking, buton back contextual (`?from=library|watchlist|discover|search` + `&q=`) și secțiune compactă de recenzii (`movie_reviews`, cu sincronizare opțională în `user_movies.user_rating` pe scala 1–5).
6. **Autentificare, Profil & Admin (`/login`, `/profile`, `/profile/edit`, `/admin`)**: Supabase Auth, progresie nivel (`LVL X`), editare profil (username + upload avatar), panou admin pentru `featured_override` și listă utilizatori.

---

## Tech Stack
- **Framework**: Next.js 16.5.3 (App Router, Turbopack, Partial Prerender, React 19)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/turbopack`)
- **Iconițe**: Heroicons (`@heroicons/react`)
- **Date Filme**: TMDB API (`src/lib/tmdb.ts`)
- **Backend / Database**: Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
  - Tabele PostgreSQL (`supabase/schema.sql`): `profiles`, `user_movies`, `featured_override`, `movie_reviews`
  - Funcții RPC: `is_admin()`, `get_movie_reviews(p_tmdb_id)` (`security definer` pentru citirea publică a recenziilor cu `username`/`avatar_url`)
  - RLS (Row Level Security) activat pe toate tabelele
- **Language**: TypeScript 5 (Strict Mode)
- **Linter & Typecheck**: ESLint 9 + `npx tsc --noEmit`

---

## Design System
Sursa de adevăr pentru paletă, tipografie (`Cinzel` + `Inter`), borduri și layout este [`docs/design_system.md`](file:///Users/cristian/web-project-app/docs/design_system.md) (**Reelwatch Noir**).

---

## Organizare Fișiere (`origin/main`)
```
src/
├── proxy.ts                    # Refresh sesiune Supabase / protecție rute
├── app/
│   ├── layout.tsx              # Root layout (Reelwatch Noir, Navbar, fonturi)
│   ├── globals.css             # Tema Tailwind v4
│   ├── page.tsx                # Dashboard (/)
│   ├── discover/page.tsx       # Filtrare catalog TMDB & Taste Engine
│   ├── search/page.tsx         # Căutare dedicată după titlu (/search?q=...)
│   ├── watchlist/page.tsx      # Filme De văzut / În curs de vizionare
│   ├── library/page.tsx        # Filme Văzute
│   ├── movie/[id]/page.tsx     # Detalii film, tracking, cast & recenzii
│   ├── profile/
│   │   ├── page.tsx            # Profil utilizator
│   │   └── edit/page.tsx       # Editare username & upload avatar
│   ├── login/page.tsx          # Autentificare / înregistrare
│   ├── admin/page.tsx          # Panou administrare
│   └── actions/
│       ├── admin.ts            # Acțiuni admin (hero override)
│       ├── auth.ts             # Acțiuni auth
│       ├── movies.ts           # Acțiuni tracking & rating (1–5) pe user_movies
│       ├── profile.ts          # Acțiuni update profil & avatar
│       └── reviews.ts          # upsertMovieReview / deleteMovieReview
├── components/
│   ├── ui/                     # Badge
│   ├── auth/                   # AuthForm
│   ├── admin/                  # HeroManager, UsersTable
│   ├── Navbar.tsx              # Navigație responsive (meniu mobil/tabletă) + search sincronizat cu /search
│   ├── HeroBanner.tsx          # Hero banner
│   ├── DiscoverControls.tsx    # Dropdown-uri Genre / Year / Sort + Reset
│   ├── EditProfileForm.tsx     # Formular editare profil & upload avatar
│   ├── MovieCard.tsx           # Card poster cu status și ?from= contextual
│   ├── MovieRow.tsx            # Carusel orizontal
│   ├── MovieActions.tsx        # Acțiuni tracking/rating pe /movie/[id]
│   ├── MovieReviews.tsx        # Secțiune compactă recenzii + composer inline
│   ├── WatchlistGrid.tsx       # Grid /watchlist cu update in-place & fade-out
│   ├── LibraryGrid.tsx         # Grid /library cu sortare client-side
│   ├── WatchlistSortMenu.tsx   # Dropdown sortare reutilizabil
│   ├── StarRating.tsx          # Selector rating
│   └── TasteEngineReveal.tsx   # Reveal recomandări pe /discover
├── lib/
│   ├── supabase/               # server.ts, client.ts
│   ├── supabase.ts             # Client helper
│   ├── tmdb.ts                 # Client TMDB (discover, search, details)
│   ├── recommendations.ts      # Recomandări & featured hero override
│   ├── user-movies.ts          # Helperi colecție & aplicare tracking
│   ├── reviews.ts              # getMovieReviews() (RPC Supabase)
│   ├── progression.ts          # Calcul nivel utilizator
│   ├── mock-movies.ts          # Date fallback
│   └── utils.ts                # cn() și utilitare
└── types/
    ├── database.ts             # Tipuri tabele/RPC Supabase (Database)
    └── movie.ts                # Tipuri filme UI / TMDB
```
