# Working Memory & Session State

Acest fișier păstrează contextul activ și starea proiectului între sesiuni.

## Stare Curentă
- **Aplicație**: **REELWATCH** (Deadlock-Inspired Movie Tracker).
- **Design System**: [`docs/design_system.md`](file:///Users/cristian/web-project-app/docs/design_system.md) — `#0D1617`, `#142123`, `#223638`, `#2EE59D`, `#1E8A63`, `#E6EFEF`, `#8FA5A6`, `#F5B942`; `Cinzel` + `Inter`.
- **Ramură Git activă**: `feature/ui-layout-and-components` (`main` intact).
- **Status Plan**: **Toți cei 7 pași din `step_plan.json` sunt finalizați.**
- **Validare**: `npx tsc --noEmit` (0 erori) și `npm run lint` (0 erori / 0 avertismente).

## Progres Step Plan
- [x] **Step 1**: Supabase Setup, Schema SQL (`supabase/schema.sql`, RLS, `current_user_role()`, trigger collision-safe) & Auth Helpers.
- [x] **Step 2**: Autentificare (`/login`) & Protecție Rute (`src/proxy.ts`).
- [x] **Step 3**: Pagina de Detalii Film (`/movie/[id]`) & Acțiuni Reale (`revalidatePath('/', 'layout')`).
- [x] **Step 4**: Tab-urile din Navbar (`/watchlist`, `/library`, `/archive`, `/discover` & Search live).
- [x] **Step 5**: Profil (`/profile`) & Sistem Dinamic de Level.
- [x] **Step 6**: Motor unificat de recomandări bazat pe profil de gust + diversitate (vibe/keywords, `mapInBatches`, dual `/recommendations` + `/discover`, excludere `watching`/`watched`/`watchlist`/`archived`, filtre `eligible`, `vote_count.gte=1000`, `vote_average.gte=7.2`, max 1 film per regizor/franciză) & `featured_override`.
- [x] **Step 7**: Dashboard Admin (`/admin`):
  - Server Actions protejate în [`src/app/actions/admin.ts`](file:///Users/cristian/web-project-app/src/app/actions/admin.ts) (`searchMoviesForHero`, `setFeaturedHero`, `clearFeaturedHero`, `updateUserRole`).
  - Componente [`src/components/admin/HeroManager.tsx`](file:///Users/cristian/web-project-app/src/components/admin/HeroManager.tsx) și [`src/components/admin/UsersTable.tsx`](file:///Users/cristian/web-project-app/src/components/admin/UsersTable.tsx).
  - Pagina protejată [`src/app/admin/page.tsx`](file:///Users/cristian/web-project-app/src/app/admin/page.tsx) (overview stats, Hero Manager, Top Tracked Films, Users Table).
  - Link **Admin** adăugat în [`src/app/profile/page.tsx`](file:///Users/cristian/web-project-app/src/app/profile/page.tsx) vizibil exclusiv pentru `role === 'admin'`.

## Idei / Pași Viitori (Opțional)
- Edit Profile (actualizare `username` / `avatar_url`).
- Ruta `/auth/callback` dacă se activează confirmarea email / OAuth.
- Recenzii text (`review` column pe `user_movies`).
