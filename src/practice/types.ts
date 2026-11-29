/** Domain types shared by server and client. See CONTEXT.md for the vocabulary. */

export type WordId = number

export const DIRECTIONS = ['recognition', 'recall'] as const
export type Direction = (typeof DIRECTIONS)[number]

/** A Card is one direction of a Word; it has no table of its own. */
export interface CardRef {
  wordId: WordId
  direction: Direction
}

export type CardKey = `${WordId}:${Direction}`

export type Grade = 'knew' | 'didnt'

export type PracticeMode = 'quiz' | 'extra'

export const cardKey = (card: CardRef): CardKey => `${card.wordId}:${card.direction}`

export const parseCardKey = (key: string): CardRef | null => {
  const match = /^(\d+):(recognition|recall)$/.exec(key)
  if (!match) return null
  return { wordId: Number(match[1]), direction: match[2] as Direction }
}

export const QUIZ_SIZE = 20
export const NEW_CARDS_PER_DAY = 10
export const EXTRA_PRACTICE_GAP = 10
