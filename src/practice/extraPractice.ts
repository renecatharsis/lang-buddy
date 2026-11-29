import { type CardKey, EXTRA_PRACTICE_GAP, parseCardKey } from './types'

const wordOf = (key: CardKey) => parseCardKey(key)?.wordId

/**
 * Picks the next Extra Practice Card uniformly at random from the pool, skipping every Card whose
 * Word was among the last `gap` shown Cards (so siblings never follow each other closely either).
 * With a small pool the gap shrinks so there is always something to show.
 */
export const nextExtraCard = (
  pool: CardKey[],
  recentlyShown: CardKey[],
  random: () => number = Math.random,
  gap: number = EXTRA_PRACTICE_GAP,
): CardKey | null => {
  if (pool.length === 0) return null
  const distinctWords = new Set(pool.map(wordOf)).size
  const window = Math.min(gap, distinctWords - 1)
  const blockedWords = new Set(recentlyShown.slice(Math.max(0, recentlyShown.length - window)).map(wordOf))
  const candidates = window > 0 ? pool.filter((key) => !blockedWords.has(wordOf(key))) : pool
  if (candidates.length === 0) return null
  return candidates[Math.floor(random() * candidates.length)]
}
