-- Reelwatch Supabase Schema
-- Run this in Supabase Dashboard -> SQL Editor

-- 1. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.user_movies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  tmdb_id integer not null,
  status text not null default 'watchlist' check (status in ('watchlist', 'watching', 'watched')),
  liked boolean not null default false,
  user_rating smallint check (user_rating is null or (user_rating >= 1 and user_rating <= 10)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, tmdb_id)
);

create index if not exists idx_user_movies_user_status
  on public.user_movies (user_id, status);

create index if not exists idx_user_movies_tmdb_id
  on public.user_movies (tmdb_id);

create table if not exists public.featured_override (
  id smallint primary key default 1 check (id = 1),
  tmdb_id integer not null,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.movie_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  tmdb_id integer not null,
  rating smallint check (rating is null or (rating >= 1 and rating <= 10)),
  body text not null check (char_length(trim(body)) between 1 and 1500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, tmdb_id)
);

create index if not exists idx_movie_reviews_tmdb_created
  on public.movie_reviews (tmdb_id, created_at desc);

-- 2. Helper Functions & Triggers
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
begin
  base_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(split_part(new.email, '@', 1), ''),
    'curator'
  );

  if exists (select 1 from public.profiles where username = base_username) then
    final_username := base_username || '_' || left(new.id::text, 6);
  else
    final_username := base_username;
  end if;

  insert into public.profiles (id, username, avatar_url, role)
  values (
    new.id,
    final_username,
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_movies_updated_at on public.user_movies;
create trigger trg_user_movies_updated_at
  before update on public.user_movies
  for each row execute function public.set_updated_at();

drop trigger if exists trg_featured_override_updated_at on public.featured_override;
create trigger trg_featured_override_updated_at
  before update on public.featured_override
  for each row execute function public.set_updated_at();

drop trigger if exists trg_movie_reviews_updated_at on public.movie_reviews;
create trigger trg_movie_reviews_updated_at
  before update on public.movie_reviews
  for each row execute function public.set_updated_at();

create or replace function public.get_movie_reviews(p_tmdb_id integer)
returns table (
  id uuid,
  user_id uuid,
  tmdb_id integer,
  rating smallint,
  body text,
  created_at timestamptz,
  updated_at timestamptz,
  username text,
  avatar_url text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id,
    r.user_id,
    r.tmdb_id,
    r.rating,
    r.body,
    r.created_at,
    r.updated_at,
    p.username,
    p.avatar_url
  from public.movie_reviews r
  left join public.profiles p on p.id = r.user_id
  where r.tmdb_id = p_tmdb_id
  order by r.updated_at desc;
$$;

-- 3. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.user_movies enable row level security;
alter table public.featured_override enable row level security;
alter table public.movie_reviews enable row level security;

-- profiles policies
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'user');

drop policy if exists "profiles_update_own_non_role" on public.profiles;
create policy "profiles_update_own_non_role"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = public.current_user_role()
  );

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- user_movies policies
drop policy if exists "user_movies_select_own_or_admin" on public.user_movies;
create policy "user_movies_select_own_or_admin"
  on public.user_movies for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "user_movies_insert_own" on public.user_movies;
create policy "user_movies_insert_own"
  on public.user_movies for insert
  with check (auth.uid() = user_id);

drop policy if exists "user_movies_update_own" on public.user_movies;
create policy "user_movies_update_own"
  on public.user_movies for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_movies_delete_own" on public.user_movies;
create policy "user_movies_delete_own"
  on public.user_movies for delete
  using (auth.uid() = user_id);

-- featured_override policies
drop policy if exists "featured_override_select_all" on public.featured_override;
create policy "featured_override_select_all"
  on public.featured_override for select
  using (true);

drop policy if exists "featured_override_insert_admin" on public.featured_override;
create policy "featured_override_insert_admin"
  on public.featured_override for insert
  with check (public.is_admin());

drop policy if exists "featured_override_update_admin" on public.featured_override;
create policy "featured_override_update_admin"
  on public.featured_override for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "featured_override_delete_admin" on public.featured_override;
create policy "featured_override_delete_admin"
  on public.featured_override for delete
  using (public.is_admin());

-- movie_reviews policies
drop policy if exists "movie_reviews_select_all" on public.movie_reviews;
create policy "movie_reviews_select_all"
  on public.movie_reviews for select
  using (true);

drop policy if exists "movie_reviews_insert_own" on public.movie_reviews;
create policy "movie_reviews_insert_own"
  on public.movie_reviews for insert
  with check (auth.uid() = user_id);

drop policy if exists "movie_reviews_update_own" on public.movie_reviews;
create policy "movie_reviews_update_own"
  on public.movie_reviews for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "movie_reviews_delete_own_or_admin" on public.movie_reviews;
create policy "movie_reviews_delete_own_or_admin"
  on public.movie_reviews for delete
  using (auth.uid() = user_id or public.is_admin());

-- 4. Backfill any pre-existing auth.users missing a profile row
insert into public.profiles (id, username, role)
select
  u.id,
  coalesce(nullif(split_part(u.email, '@', 1), ''), 'curator') || '_' || left(u.id::text, 6),
  'user'
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
)
on conflict (id) do nothing;
