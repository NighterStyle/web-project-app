# Reelwatch

Reelwatch is a movie watchlist and review web app built with Next.js and Supabase. Users can search for movies, track what they want to watch or have already watched, rate films, and leave reviews. Movie information and posters are loaded from the TMDB API.

## Features

- Browse trending and popular movies on the home and discover pages (`/`, `/discover`)
- Search for movies by title (`/search`)
- View movie details including overview, genres, runtime, top cast, and TMDB rating (`/movie/[id]`)
- Manage a personal watchlist and library with statuses (`watchlist`, `watching`, `watched`), likes, and ratings (`/watchlist`, `/library`)
- Write, edit, and delete reviews on movie pages
- Sign up, log in, and view your profile (`/login`, `/profile`)
- Admin page to override the featured movie on the home page (`/admin`)

## Tech Stack

- **Framework:** Next.js 16.5.3 (App Router)
- **UI:** React 19, Tailwind CSS v4, Heroicons
- **Language:** TypeScript 5
- **Database & Auth:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **External API:** The Movie Database (TMDB) API

## Project Structure

- `src/app/` — pages, layouts, and Server Actions (`src/app/actions/`)
- `src/components/` — reusable UI components
- `src/lib/` — TMDB client, Supabase helpers, review queries, and recommendation logic
- `src/proxy.ts` — Supabase session refresh and route protection
- `supabase/schema.sql` — database tables, triggers, RPC function, and Row Level Security policies

## Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Use either a TMDB v4 Read Access Token or a v3 API key (access token takes priority)
TMDB_ACCESS_TOKEN=your_tmdb_read_access_token
TMDB_API_KEY=your_tmdb_api_key
```

You can find the Supabase values in your Supabase project settings under **API**. TMDB credentials can be created in your TMDB account settings under **API**.

## Supabase Setup

1. Create a new project on [Supabase](https://supabase.com/).
2. Open the **SQL Editor** in the Supabase dashboard.
3. Copy the contents of [`supabase/schema.sql`](./supabase/schema.sql) and run the script.

This creates the following tables with Row Level Security (RLS) enabled:

- `profiles` — user profile data and role (`user` or `admin`), created automatically on sign-up via trigger
- `user_movies` — each user's movie statuses, likes, and ratings
- `movie_reviews` — user reviews and ratings, loaded via the `get_movie_reviews(integer)` function
- `featured_override` — stores the admin-selected featured movie for the home page

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Add your environment variables to `.env.local` and run the Supabase schema from `supabase/schema.sql`.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run start` — run the production build
- `npm run lint` — run ESLint checks
