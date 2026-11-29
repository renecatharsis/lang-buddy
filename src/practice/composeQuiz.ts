import { type CardRef, type Direction, NEW_CARDS_PER_DAY, QUIZ_SIZE, type WordId } from './types'

/** A Card the Learner has already been introduced to (it has a schedule). */
export interface ScheduledCard extends CardRef {
  dueAt: Date
  /** FSRS estimate of the chance to recall the Card right now (0..1). */
  retrievability: number
}

export interface ComposeQuizInput {
  now: Date
  scheduled: ScheduledCard[]
  /** All Words in the order they were added (oldest first). */
  wordsInOrder: WordId[]
  /** Words whose Recognition Card has been answered "knew it" at least once. */
  recognitionKnown: ReadonlySet<WordId>
  /** New Cards the Learner was already introduced to today (Europe/Berlin). */
  newCardsIntroducedToday: number
  random?: () => number
  quizSize?: number
  newCardsPerDay?: number
}

/**
 * Picks the Cards for a Quiz:
 * 1. Due Cards, lowest recall probability first
 * 2. then New Cards in the order their Words were added, within the daily New Card limit
 * Never both Cards of one Word. The chosen Cards are returned in random order.
 */
export const composeQuiz = ({
  now,
  scheduled,
  wordsInOrder,
  recognitionKnown,
  newCardsIntroducedToday,
  random = Math.random,
  quizSize = QUIZ_SIZE,
  newCardsPerDay = NEW_CARDS_PER_DAY,
}: ComposeQuizInput): CardRef[] => {
  const picked: CardRef[] = []
  const usedWords = new Set<WordId>()
  const pick = (card: CardRef) => {
    picked.push({ wordId: card.wordId, direction: card.direction })
    usedWords.add(card.wordId)
  }

  const due = scheduled
    .filter((card) => card.dueAt.getTime() <= now.getTime())
    .sort((a, b) => a.retrievability - b.retrievability || a.dueAt.getTime() - b.dueAt.getTime())
  for (const card of due) {
    if (picked.length >= quizSize) break
    if (!usedWords.has(card.wordId)) pick(card)
  }

  let newAllowance = Math.max(0, newCardsPerDay - newCardsIntroducedToday)
  if (newAllowance > 0 && picked.length < quizSize) {
    const introduced = new Set(scheduled.map((card) => `${card.wordId}:${card.direction}`))
    const isNew = (wordId: WordId, direction: Direction) => !introduced.has(`${wordId}:${direction}`)
    for (const wordId of wordsInOrder) {
      if (newAllowance === 0 || picked.length >= quizSize) break
      if (usedWords.has(wordId)) continue
      if (isNew(wordId, 'recognition')) {
        pick({ wordId, direction: 'recognition' })
        newAllowance--
      } else if (recognitionKnown.has(wordId) && isNew(wordId, 'recall')) {
        pick({ wordId, direction: 'recall' })
        newAllowance--
      }
    }
  }

  return shuffle(picked, random)
}

export const shuffle = <T>(items: T[], random: () => number = Math.random): T[] => {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
