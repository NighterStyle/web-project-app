import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  discoverMoviesBySignals,
  getMovieDetails,
  getMovieTasteSignals,
  getRecommendedMovies,
  getTmdbMovieRecommendations,
  splitHeroTitle,
  type FeaturedMovieHero,
  type MovieTasteSignals,
} from '@/lib/tmdb'
import type { UserMovieStatus } from '@/types/database'
import type { Movie } from '@/types/movie'

const BATCH_SIZE = 8
const MAX_PROFILE_MOVIES = 15
const MAX_POSITIVE_SEEDS = 6
const MAX_RECENT_SEEDS = 3
const MAX_NEGATIVE_SEEDS = 2
const MAX_SOURCE_A_CANDIDATES = 14
const MAX_SOURCE_B_CANDIDATES = 6

interface UserMovieSignalRow {
  tmdb_id: number
  status: UserMovieStatus
  liked: boolean
  user_rating: number | null
  updated_at: string
}

interface WeightedMovieRow extends UserMovieSignalRow {
  weight: number
}

interface TasteProfile {
  normalizedGenreWeights: Record<string, number>
  keywordWeights: Record<string, number>
  directorWeights: Record<string, number>
  actorWeights: Record<string, number>
  topGenres: string[]
  topKeywords: string[]
  topKeywordIds: number[]
  topGenreIds: number[]
}

interface CandidateMovie {
  movie: Movie
  seedMatchCount: number
}

interface ScoredCandidate {
  movie: Movie
  signals: MovieTasteSignals | null
  finalScore: number
  dislikePenalty: number
}

export interface PersonalizedRecommendationsResult {
  movies: Movie[]
  isPersonalized: boolean
  topGenres: string[]
  topKeywords: string[]
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

async function mapInBatches<T, R>(
  items: T[],
  batchSize: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = []
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize)
    const batchResults = await Promise.all(batch.map(fn))
    results.push(...batchResults)
  }
  return results
}

function computeTasteWeight(row: UserMovieSignalRow): number {
  if (typeof row.user_rating === 'number') {
    if (row.user_rating >= 9) return row.liked ? 3.5 : 3
    if (row.user_rating >= 7) return row.liked ? 2.5 : 2
    if (row.user_rating === 5 || row.user_rating === 6) return 0.5
    if (row.user_rating === 3 || row.user_rating === 4) return -2
    if (row.user_rating <= 2) return -3
  }
  if (row.user_rating === null && row.liked) return 2
  return 0
}

function addWeight(map: Record<string, number>, key: string, delta: number) {
  map[key] = (map[key] ?? 0) + delta
}

function sumWeights(map: Record<string, number>, keys: string[]): number {
  let total = 0
  for (const key of keys) {
    total += map[key] ?? 0
  }
  return total
}

function topPositiveKeys(map: Record<string, number>, count: number): string[] {
  return Object.entries(map)
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([key]) => key)
}

async function buildTasteProfile(
  weightedRows: WeightedMovieRow[]
): Promise<TasteProfile> {
  const impactful = [...weightedRows]
    .sort((a, b) => {
      const absDiff = Math.abs(b.weight) - Math.abs(a.weight)
      if (absDiff !== 0) return absDiff
      return b.updated_at.localeCompare(a.updated_at)
    })
    .slice(0, MAX_PROFILE_MOVIES)

  const signalList = await mapInBatches(impactful, BATCH_SIZE, (row) =>
    getMovieTasteSignals(row.tmdb_id)
  )

  const genreWeights: Record<string, number> = {}
  const keywordWeights: Record<string, number> = {}
  const directorWeights: Record<string, number> = {}
  const actorWeights: Record<string, number> = {}
  const genreIdByName = new Map<string, number>()
  const keywordIdByName = new Map<string, number>()

  for (let i = 0; i < impactful.length; i += 1) {
    const signals = signalList[i]
    if (!signals) continue
    const { weight } = impactful[i]
    const keywordDelta = weight < 0 ? weight * 0.5 : weight

    for (const genre of signals.genres) {
      addWeight(genreWeights, genre.name, weight)
      genreIdByName.set(genre.name, genre.id)
    }
    for (const keyword of signals.keywords) {
      addWeight(keywordWeights, keyword.name, keywordDelta)
      keywordIdByName.set(keyword.name, keyword.id)
    }
    for (const director of signals.directors) {
      addWeight(directorWeights, director, weight)
    }
    for (const actor of signals.topCast) {
      addWeight(actorWeights, actor, weight)
    }
  }

  let maxAbsGenreWeight = 1
  for (const val of Object.values(genreWeights)) {
    maxAbsGenreWeight = Math.max(maxAbsGenreWeight, Math.abs(val))
  }

  const normalizedGenreWeights: Record<string, number> = {}
  for (const [name, val] of Object.entries(genreWeights)) {
    normalizedGenreWeights[name] = val / maxAbsGenreWeight
  }

  const topGenres = topPositiveKeys(genreWeights, 3)
  const topKeywords = topPositiveKeys(keywordWeights, 3)
  const topKeywordIds = topKeywords
    .map((name) => keywordIdByName.get(name))
    .filter((id): id is number => typeof id === 'number')
  const topGenreIds = topGenres
    .slice(0, 2)
    .map((name) => genreIdByName.get(name))
    .filter((id): id is number => typeof id === 'number')

  return {
    normalizedGenreWeights,
    keywordWeights,
    directorWeights,
    actorWeights,
    topGenres,
    topKeywords,
    topKeywordIds,
    topGenreIds,
  }
}

function pickPositiveSeeds(
  weightedRows: WeightedMovieRow[]
): WeightedMovieRow[] {
  // weightedRows preserves updated_at desc order from Supabase
  const eligible = weightedRows.filter((row) => row.weight >= 2)
  const recent = eligible.slice(0, MAX_RECENT_SEEDS)
  const pickedIds = new Set(recent.map((row) => row.tmdb_id))

  const remaining = eligible
    .filter((row) => !pickedIds.has(row.tmdb_id))
    .sort((a, b) => {
      const ratingDiff = (b.user_rating ?? 0) - (a.user_rating ?? 0)
      if (ratingDiff !== 0) return ratingDiff
      if (b.weight !== a.weight) return b.weight - a.weight
      return b.updated_at.localeCompare(a.updated_at)
    })
    .slice(0, MAX_POSITIVE_SEEDS - recent.length)

  return [...recent, ...remaining]
}

async function buildNegativeHits(
  negativeSeeds: UserMovieSignalRow[]
): Promise<Map<string, number>> {
  const hits = new Map<string, number>()
  if (negativeSeeds.length === 0) return hits

  const batches = await mapInBatches(negativeSeeds, BATCH_SIZE, (seed) =>
    getTmdbMovieRecommendations(seed.tmdb_id)
  )

  for (const list of batches) {
    for (const movie of list) {
      hits.set(movie.id, (hits.get(movie.id) ?? 0) + 1)
    }
  }

  return hits
}

async function buildCandidatePool(
  positiveSeeds: WeightedMovieRow[],
  profile: TasteProfile,
  excludedIds: Set<string>
): Promise<CandidateMovie[]> {
  const sourceAMap = new Map<string, CandidateMovie>()

  if (positiveSeeds.length > 0) {
    const batches = await mapInBatches(positiveSeeds, BATCH_SIZE, (seed) =>
      getTmdbMovieRecommendations(seed.tmdb_id)
    )

    for (const list of batches) {
      for (const movie of list) {
        if (excludedIds.has(movie.id)) continue
        const existing = sourceAMap.get(movie.id)
        if (existing) {
          existing.seedMatchCount += 1
        } else {
          sourceAMap.set(movie.id, { movie, seedMatchCount: 1 })
        }
      }
    }
  }

  const sourceATop = Array.from(sourceAMap.values())
    .sort((a, b) => {
      const scoreA = a.seedMatchCount * 3 + (a.movie.rating ?? 0)
      const scoreB = b.seedMatchCount * 3 + (b.movie.rating ?? 0)
      return scoreB - scoreA
    })
    .slice(0, MAX_SOURCE_A_CANDIDATES)

  const sourceAIds = new Set(sourceATop.map((item) => item.movie.id))

  const discovered = await discoverMoviesBySignals({
    keywordIds: profile.topKeywordIds,
    genreIds: profile.topGenreIds,
  })

  const sourceB: CandidateMovie[] = []
  const seenB = new Set<string>()
  for (const movie of discovered) {
    if (sourceB.length >= MAX_SOURCE_B_CANDIDATES) break
    if (
      excludedIds.has(movie.id) ||
      sourceAIds.has(movie.id) ||
      seenB.has(movie.id)
    ) {
      continue
    }
    seenB.add(movie.id)
    sourceB.push({ movie, seedMatchCount: 0 })
  }

  return [...sourceATop, ...sourceB]
}

function scoreCandidate(
  candidate: CandidateMovie,
  signals: MovieTasteSignals | null,
  profile: TasteProfile,
  negativeHits: Map<string, number>
): ScoredCandidate {
  const seedScore = candidate.seedMatchCount * 3.0
  const keywordScore = signals
    ? clamp(
        sumWeights(
          profile.keywordWeights,
          signals.keywords.map((k) => k.name)
        ) * 1.8,
        -6,
        14
      )
    : 0
  const genreScore = signals
    ? clamp(
        sumWeights(
          profile.normalizedGenreWeights,
          signals.genres.map((g) => g.name)
        ) * 2.5,
        -5,
        6
      )
    : 0
  const directorScore = signals
    ? clamp(sumWeights(profile.directorWeights, signals.directors) * 1.2, -4, 4)
    : 0
  const actorScore = signals
    ? clamp(sumWeights(profile.actorWeights, signals.topCast) * 0.5, -2, 2.5)
    : 0
  const qualityScore = ((candidate.movie.rating ?? 6) - 6) * 0.8
  const dislikePenalty = (negativeHits.get(candidate.movie.id) ?? 0) * 5

  const finalScore =
    seedScore +
    keywordScore +
    genreScore +
    directorScore +
    actorScore +
    qualityScore -
    dislikePenalty

  return {
    movie: candidate.movie,
    signals,
    finalScore,
    dislikePenalty,
  }
}

function rerankForDiversity(
  scored: ScoredCandidate[],
  limit: number
): Movie[] {
  const sorted = [...scored].sort((a, b) => b.finalScore - a.finalScore)
  const selected: Movie[] = []
  const deferred: ScoredCandidate[] = []
  const usedDirectors = new Set<string>()
  const usedCollections = new Set<number>()

  for (const item of sorted) {
    if (selected.length >= limit) break

    const directors = item.signals?.directors ?? []
    const collectionId = item.signals?.collectionId ?? null
    const directorConflict = directors.some((d) => usedDirectors.has(d))
    const collectionConflict =
      collectionId !== null && usedCollections.has(collectionId)

    if (directorConflict || collectionConflict) {
      deferred.push(item)
      continue
    }

    selected.push(item.movie)
    for (const d of directors) usedDirectors.add(d)
    if (collectionId !== null) usedCollections.add(collectionId)
  }

  if (selected.length < limit && deferred.length > 0) {
    for (const item of deferred) {
      if (selected.length >= limit) break
      selected.push(item.movie)
    }
  }

  return selected
}

export async function getFeaturedHeroOverride(): Promise<FeaturedMovieHero | null> {
  await connection()
  try {
    const supabase = await createClient()
    const { data: override } = await supabase
      .from('featured_override')
      .select('tmdb_id')
      .eq('id', 1)
      .maybeSingle()

    if (!override?.tmdb_id) return null

    const details = await getMovieDetails(String(override.tmdb_id))
    if (!details) return null

    const { line1, line2 } = splitHeroTitle(details.title)

    return {
      id: String(details.id),
      titleLine1: line1,
      titleLine2: line2,
      rating: details.rating.toFixed(1),
      genres: details.genres.slice(0, 3).map((g) => g.toUpperCase()),
      backdropUrl: details.backdropUrl,
    }
  } catch {
    return null
  }
}

export async function getPersonalizedRecommendations(
  limit = 12
): Promise<PersonalizedRecommendationsResult> {
  await connection()
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return {
        movies: await getRecommendedMovies(limit),
        isPersonalized: false,
        topGenres: [],
        topKeywords: [],
      }
    }

    const { data: rows } = await supabase
      .from('user_movies')
      .select('tmdb_id, status, liked, user_rating, updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })

    const allRows: UserMovieSignalRow[] = rows ?? []

    const excludedIds = new Set<string>(
      allRows
        .filter(
          (r) =>
            r.status === 'watched' ||
            r.status === 'watching' ||
            r.status === 'watchlist'
        )
        .map((r) => String(r.tmdb_id))
    )

    const weightedRows: WeightedMovieRow[] = allRows
      .map((row) => ({ ...row, weight: computeTasteWeight(row) }))
      .filter((row) => row.weight !== 0)

    if (weightedRows.length === 0) {
      const fallback = await getRecommendedMovies(limit * 2)
      return {
        movies: fallback.filter((m) => !excludedIds.has(m.id)).slice(0, limit),
        isPersonalized: false,
        topGenres: [],
        topKeywords: [],
      }
    }

    const positiveSeeds = pickPositiveSeeds(weightedRows)
    const negativeSeeds = allRows
      .filter((r) => typeof r.user_rating === 'number' && r.user_rating <= 4)
      .slice(0, MAX_NEGATIVE_SEEDS)

    for (const seed of positiveSeeds) excludedIds.add(String(seed.tmdb_id))
    for (const seed of negativeSeeds) excludedIds.add(String(seed.tmdb_id))

    const [profile, negativeHits] = await Promise.all([
      buildTasteProfile(weightedRows),
      buildNegativeHits(negativeSeeds),
    ])

    const candidates = await buildCandidatePool(
      positiveSeeds,
      profile,
      excludedIds
    )

    const candidateSignals = await mapInBatches(
      candidates,
      BATCH_SIZE,
      (item) => getMovieTasteSignals(item.movie.id)
    )

    const scored = candidates.map((candidate, idx) =>
      scoreCandidate(candidate, candidateSignals[idx], profile, negativeHits)
    )

    const eligible = scored.filter(
      (c) => c.dislikePenalty === 0 && c.finalScore > 0
    )

    const ranked = rerankForDiversity(eligible, limit)

    if (ranked.length < limit) {
      const fallback = await getRecommendedMovies(limit * 2)
      const seen = new Set(ranked.map((m) => m.id))
      for (const movie of fallback) {
        if (ranked.length >= limit) break
        if (
          excludedIds.has(movie.id) ||
          seen.has(movie.id) ||
          negativeHits.has(movie.id)
        ) {
          continue
        }
        ranked.push(movie)
        seen.add(movie.id)
      }
    }

    return {
      movies: ranked.slice(0, limit),
      isPersonalized: eligible.length > 0,
      topGenres: profile.topGenres,
      topKeywords: profile.topKeywords,
    }
  } catch {
    return {
      movies: await getRecommendedMovies(limit),
      isPersonalized: false,
      topGenres: [],
      topKeywords: [],
    }
  }
}
