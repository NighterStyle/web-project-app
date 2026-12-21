export const FILMS_PER_LEVEL = 5

export type NoirRank = 'Viewer' | 'Archivist' | 'Noir Critic' | 'Auteur'

export interface ProgressionStats {
  level: number
  nextLevel: number
  rank: NoirRank
  watchedCount: number
  watchedInLevel: number
  remainingForNext: number
  progressPct: number
}

export function getNoirRank(level: number): NoirRank {
  if (level >= 21) return 'Auteur'
  if (level >= 11) return 'Noir Critic'
  if (level >= 5) return 'Archivist'
  return 'Viewer'
}

export function computeProgression(watchedCount: number): ProgressionStats {
  const safeCount = Number.isFinite(watchedCount)
    ? Math.max(0, Math.floor(watchedCount))
    : 0
  const level = Math.floor(safeCount / FILMS_PER_LEVEL) + 1
  const watchedInLevel = safeCount % FILMS_PER_LEVEL
  const progressPct = Math.round((watchedInLevel / FILMS_PER_LEVEL) * 100)

  return {
    level,
    nextLevel: level + 1,
    rank: getNoirRank(level),
    watchedCount: safeCount,
    watchedInLevel,
    remainingForNext: FILMS_PER_LEVEL - watchedInLevel,
    progressPct,
  }
}
