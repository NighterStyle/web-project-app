import { cacheLife } from 'next/cache'
import type { Movie, TrackingStatus } from '@/types/movie'

const TMDB_BASE_URL = 'https://api.themoviedb.org/3'
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p'

const NOISY_KEYWORDS: ReadonlySet<string> = new Set([
  'aftercreditsstinger',
  'duringcreditsstinger',
  'imax',
  '3d',
  'sequel',
  'remake',
  'based on novel or book',
  'based on comic',
  'woman director',
])

const GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
}

export const TMDB_GENRES: { id: number; name: string }[] = Object.entries(
  GENRE_MAP
)
  .map(([id, name]) => ({ id: Number(id), name }))
  .sort((a, b) => a.name.localeCompare(b.name))

interface TmdbMovieResult {
  id: number
  title: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date?: string
  vote_average: number
  genre_ids: number[]
}

interface TmdbListResponse {
  results: TmdbMovieResult[]
}

export interface FeaturedMovieHero {
  id: string
  titleLine1: string
  titleLine2: string
  rating: string
  genres: string[]
  backdropUrl: string | null
}

export interface MovieCastMember {
  id: number
  name: string
  character: string
  profileUrl: string | null
}

export interface MovieDetails {
  id: number
  title: string
  tagline: string | null
  overview: string
  runtime: number | null
  releaseYear: number | null
  rating: number
  voteCount: number
  genres: string[]
  posterUrl: string | null
  backdropUrl: string | null
  cast: MovieCastMember[]
  trailerKey: string | null
}

export interface MovieTasteSignals {
  genres: Array<{ id: number; name: string }>
  keywords: Array<{ id: number; name: string }>
  directors: string[]
  topCast: string[]
  collectionId: number | null
}

interface TmdbTasteSignalsResponse {
  genres?: Array<{ id: number; name: string }>
  belongs_to_collection?: { id: number; name: string } | null
  credits?: {
    cast?: Array<{ name: string }>
    crew?: Array<{ job?: string; name: string }>
  }
  keywords?: {
    keywords?: Array<{ id: number; name: string }>
  }
}

interface TmdbMovieDetailsResponse {
  id: number
  title: string
  tagline?: string
  overview?: string
  runtime?: number | null
  release_date?: string
  vote_average: number
  vote_count: number
  genres?: { id: number; name: string }[]
  poster_path: string | null
  backdrop_path: string | null
  credits?: {
    cast?: {
      id: number
      name: string
      character?: string
      profile_path: string | null
    }[]
  }
  videos?: {
    results?: {
      key: string
      site: string
      type: string
      official?: boolean
    }[]
  }
}

export function isTmdbConfigured(): boolean {
  return Boolean(process.env.TMDB_ACCESS_TOKEN || process.env.TMDB_API_KEY)
}

export function getTmdbImageUrl(
  path: string | null | undefined,
  size: 'w500' | 'w780' | 'w1280' | 'original' = 'w500'
): string | null {
  if (!path) return null
  return `${TMDB_IMAGE_BASE}/${size}${path}`
}

async function fetchTmdb<T>(
  endpoint: string,
  params: Record<string, string> = {}
): Promise<T | null> {
  const accessToken = process.env.TMDB_ACCESS_TOKEN
  const apiKey = process.env.TMDB_API_KEY

  if (!accessToken && !apiKey) return null

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`)
  url.searchParams.set('language', 'en-US')

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }

  const headers: HeadersInit = {
    Accept: 'application/json',
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  } else if (apiKey) {
    url.searchParams.set('api_key', apiKey)
  }

  try {
    const res = await fetch(url.toString(), {
      headers,
    })

    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

function mapTmdbToMovie(
  item: TmdbMovieResult,
  status: TrackingStatus
): Movie {
  const primaryGenre =
    item.genre_ids.length > 0
      ? (GENRE_MAP[item.genre_ids[0]] ?? 'Other')
      : 'Other'
  const releaseYear = item.release_date
    ? Number.parseInt(item.release_date.slice(0, 4), 10)
    : null

  return {
    id: String(item.id),
    user_id: 'tmdb',
    title: item.title,
    genre: primaryGenre,
    release_year: Number.isNaN(releaseYear) ? null : releaseYear,
    watched: status === 'WATCHED',
    status,
    rating: Number(item.vote_average.toFixed(1)),
    review: item.overview || null,
    poster_url: getTmdbImageUrl(item.poster_path, 'w500'),
    progress:
      status === 'WATCHED' ? 100 : status === 'WATCHING' ? 68 : 0,
    created_at: item.release_date || new Date().toISOString(),
  }
}

export function splitHeroTitle(rawTitle: string): { line1: string; line2: string } {
  const title = rawTitle.trim().toUpperCase()
  const words = title.split(/\s+/)

  if (words.length <= 1) {
    return { line1: 'FEATURED FILM', line2: title }
  }

  if (words.length === 2) {
    return { line1: words[0], line2: words[1] }
  }

  const splitIndex = title.includes(':')
    ? words.findIndex((w) => w.endsWith(':')) + 1
    : Math.max(1, words.length - 2)

  const line1 = words.slice(0, splitIndex).join(' ')
  const line2 = words.slice(splitIndex).join(' ')

  return {
    line1: line1 || 'FEATURED FILM',
    line2: line2 || title,
  }
}

export async function getTrendingMovies(limit = 12): Promise<{
  hero: FeaturedMovieHero | null
  movies: Movie[]
}> {
  'use cache'

  const data = await fetchTmdb<TmdbListResponse>('/trending/movie/week')
  if (!data?.results?.length) {
    return { hero: null, movies: [] }
  }

  const featured =
    data.results.find((item) => item.backdrop_path && item.poster_path) ??
    data.results[0]
  const { line1, line2 } = splitHeroTitle(featured.title)

  const hero: FeaturedMovieHero = {
    id: String(featured.id),
    titleLine1: line1,
    titleLine2: line2,
    rating: featured.vote_average.toFixed(1),
    genres: featured.genre_ids
      .slice(0, 3)
      .map((id) => GENRE_MAP[id]?.toUpperCase())
      .filter((name): name is string => Boolean(name)),
    backdropUrl: getTmdbImageUrl(featured.backdrop_path, 'w1280'),
  }

  const movies = data.results
    .slice(0, limit)
    .map((item) => mapTmdbToMovie(item, 'QUEUED'))

  return { hero, movies }
}

export async function getRecommendedMovies(limit = 12): Promise<Movie[]> {
  'use cache'

  const data = await fetchTmdb<TmdbListResponse>('/movie/top_rated', {
    page: '1',
  })
  if (!data?.results?.length) return []

  return data.results
    .slice(0, limit)
    .map((item) => mapTmdbToMovie(item, 'QUEUED'))
}

export async function getTmdbMovieRecommendations(
  tmdbId: number
): Promise<Movie[]> {
  'use cache'
  cacheLife('days')

  if (!Number.isFinite(tmdbId) || tmdbId <= 0) return []

  const data = await fetchTmdb<TmdbListResponse>(
    `/movie/${tmdbId}/recommendations`,
    { page: '1' }
  )
  if (!data?.results?.length) return []

  return data.results.map((item) => mapTmdbToMovie(item, 'QUEUED'))
}

export async function getMovieTasteSignals(
  tmdbId: number | string
): Promise<MovieTasteSignals | null> {
  'use cache'
  cacheLife('days')

  const numericId =
    typeof tmdbId === 'number' ? tmdbId : Number.parseInt(tmdbId, 10)
  if (!Number.isFinite(numericId) || numericId <= 0) return null

  const data = await fetchTmdb<TmdbTasteSignalsResponse>(
    `/movie/${numericId}`,
    { append_to_response: 'credits,keywords' }
  )
  if (!data) return null

  const genres = (data.genres ?? []).map((g) => ({ id: g.id, name: g.name }))

  const keywords = (data.keywords?.keywords ?? [])
    .map((k) => ({ id: k.id, name: k.name.trim().toLowerCase() }))
    .filter((k) => k.name.length > 0 && !NOISY_KEYWORDS.has(k.name))
    .slice(0, 10)

  const directors = Array.from(
    new Set(
      (data.credits?.crew ?? [])
        .filter((member) => member.job === 'Director' && member.name)
        .map((member) => member.name)
    )
  )

  const topCast = (data.credits?.cast ?? [])
    .slice(0, 5)
    .map((member) => member.name)
    .filter(Boolean)

  return {
    genres,
    keywords,
    directors,
    topCast,
    collectionId: data.belongs_to_collection?.id ?? null,
  }
}

export async function discoverMoviesBySignals(params: {
  keywordIds: number[]
  genreIds: number[]
}): Promise<Movie[]> {
  'use cache'
  cacheLife('days')

  const queryParams: Record<string, string> = {
    include_adult: 'false',
    sort_by: 'vote_average.desc',
    'vote_count.gte': '1000',
    'vote_average.gte': '7.2',
  }

  const validKeywords = params.keywordIds
    .filter((id) => Number.isFinite(id) && id > 0)
    .slice(0, 3)
  const validGenres = params.genreIds
    .filter((id) => Number.isFinite(id) && id > 0)
    .slice(0, 2)

  if (validKeywords.length > 0) {
    queryParams.with_keywords = validKeywords.join('|')
  } else if (validGenres.length > 0) {
    queryParams.with_genres = validGenres.join('|')
  } else {
    return []
  }

  const data = await fetchTmdb<TmdbListResponse>('/discover/movie', queryParams)
  if (!data?.results?.length) return []

  return data.results.map((item) => mapTmdbToMovie(item, 'QUEUED'))
}

export async function searchTmdbMovies(query: string): Promise<Movie[]> {
  'use cache'

  const trimmed = query.trim()
  if (!trimmed) return []

  const data = await fetchTmdb<TmdbListResponse>('/search/movie', {
    query: trimmed,
    include_adult: 'false',
  })
  if (!data?.results?.length) return []

  return data.results.map((item) => mapTmdbToMovie(item, 'QUEUED'))
}

export interface DiscoverParams {
  genreId?: string
  year?: string
  sortBy?: 'popularity.desc' | 'vote_average.desc' | 'primary_release_date.desc'
  limit?: number
}

export async function discoverTmdbMovies({
  genreId,
  year,
  sortBy = 'popularity.desc',
  limit = 20,
}: DiscoverParams = {}): Promise<Movie[]> {
  'use cache'

  const params: Record<string, string> = {
    include_adult: 'false',
    sort_by: sortBy,
    'vote_count.gte': sortBy === 'vote_average.desc' ? '200' : '20',
  }

  if (genreId && /^\d+$/.test(genreId)) {
    params.with_genres = genreId
  }

  if (year && /^\d{4}$/.test(year)) {
    params.primary_release_year = year
  }

  const data = await fetchTmdb<TmdbListResponse>('/discover/movie', params)
  if (!data?.results?.length) return []

  return data.results
    .slice(0, limit)
    .map((item) => mapTmdbToMovie(item, 'QUEUED'))
}

export async function getMovieDetails(
  id: string
): Promise<MovieDetails | null> {
  'use cache'

  const numericId = Number.parseInt(id, 10)
  if (!Number.isFinite(numericId) || numericId <= 0) return null

  const data = await fetchTmdb<TmdbMovieDetailsResponse>(
    `/movie/${numericId}`,
    { append_to_response: 'credits,videos' }
  )
  if (!data) return null

  const releaseYear = data.release_date
    ? Number.parseInt(data.release_date.slice(0, 4), 10)
    : null

  const videos = data.videos?.results ?? []
  const trailer =
    videos.find(
      (v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official
    ) ??
    videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ??
    videos.find((v) => v.site === 'YouTube') ??
    null

  const cast: MovieCastMember[] = (data.credits?.cast ?? [])
    .slice(0, 8)
    .map((member) => ({
      id: member.id,
      name: member.name,
      character: member.character ?? '',
      profileUrl: getTmdbImageUrl(member.profile_path, 'w500'),
    }))

  return {
    id: data.id,
    title: data.title,
    tagline: data.tagline?.trim() || null,
    overview: data.overview?.trim() || 'No synopsis available yet.',
    runtime: typeof data.runtime === 'number' && data.runtime > 0 ? data.runtime : null,
    releaseYear: Number.isNaN(releaseYear) ? null : releaseYear,
    rating: Number(data.vote_average.toFixed(1)),
    voteCount: data.vote_count,
    genres: (data.genres ?? []).map((g) => g.name),
    posterUrl: getTmdbImageUrl(data.poster_path, 'w500'),
    backdropUrl: getTmdbImageUrl(data.backdrop_path, 'w1280'),
    cast,
    trailerKey: trailer?.key ?? null,
  }
}
