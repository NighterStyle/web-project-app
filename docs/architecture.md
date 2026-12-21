# Architecture & Tech Stack

## Aplicația
**Aplicația 6: Listă de filme de văzut (Watchlist & Movie Review App)**

### Funcționalități Principale
1. **Catalog de filme**: Explorare filme, detalii film (titlu, an, gen, descriere, poster).
2. **Sistem Watchlist**: Clasificare în două stări principale: „De văzut” (Watchlist) vs. „Văzute” (Watched).
3. **Sistem de Review & Rating**: Evaluare cu note de la 1 la 5 stele și recenzii text asociate fiecărui utilizator.
4. **Filtrare & Sortare**: Sortare dinamică după notă (medie sau notă proprie) și după data adăugării.
5. **Autentificare & Securitate**: Supabase Auth + RLS (Row Level Security) pentru liste și recenzii per utilizator.

---

## Tech Stack
- **Framework**: Next.js 16 (App Router, Turbopack, React 19)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/turbopack`)
- **Iconițe**: Heroicons (`@heroicons/react`)
- **Backend / Database / Storage**: Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
  - PostgreSQL cu tabele: `movies`, `watchlist`, `reviews`, `profiles`
  - Supabase Storage: bucket dedicat pentru postere filme
  - RLS activat pe toate tabelele
- **Language**: TypeScript 5 (Strict Mode)
- **Linter & Typecheck**: ESLint 9 + `npx tsc --noEmit`

---

## Design System: Modern Emerald / Sci-Fi Midnight
- **Fundal principal**: `bg-zinc-950` / `bg-slate-950`
- **Carduri & containere**: `bg-slate-900/80` cu borduri subtile `border-slate-800` și `backdrop-blur-sm`
- **Accente & Stări active**: `text-emerald-400`, `bg-emerald-500`, hover states `hover:bg-emerald-600`
- **Rating**: Stele `text-emerald-400` / `text-amber-400` cu contrast pe fundal întunecat
- **Tipografie & Stil Componente**: Inspirat din shadcn/ui (componente atomice în `src/components/ui/`, compozabile, accesibile)

---

## Organizare Fișiere
```
src/
├── app/
│   ├── layout.tsx              # Root layout (temă midnight, header nav, container)
│   ├── page.tsx                # Pagina principală / Catalog filme
│   ├── watchlist/              # Pagina personală Watchlist ("De văzut" / "Văzute")
│   ├── movie/[id]/             # Pagina de detaliu film & formular adăugare recenzie
│   └── globals.css             # Tema Tailwind v4
├── components/
│   ├── ui/                     # Componente atomice (Button, Card, Badge, Input, StarRating)
│   ├── layout/                 # Navbar, Footer
│   ├── movies/                 # MovieCard, MovieGrid, MovieFilters
│   └── reviews/                # ReviewCard, ReviewForm, StarPicker
├── lib/
│   ├── supabase.ts             # Supabase client singleton
│   └── utils.ts                # Funcții ajutătoare (cn, formatters)
└── types/
    └── database.ts             # Tipuri TypeScript pentru entitățile bazei de date
```
