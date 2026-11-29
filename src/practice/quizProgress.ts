import { type CardKey, type Grade } from './types'

export interface QuizAnswer {
  card: CardKey
  grade: Grade
}

export interface QuizProgress {
  /** The Card to ask next, or null when the Quiz is complete. */
  next: CardKey | null
  /** Whether `next` is the end-of-Quiz re-ask of a Card answered "didn't know it". */
  nextIsReask: boolean
  /** Cards of the Quiz answered at least once. */
  answered: number
  total: number
  /** Re-asks due at the end of the Quiz, and how many of them are done. */
  reasks: number
  reasksDone: number
  complete: boolean
}

/**
 * Where a Quiz stands, derived only from its Cards and the answers given so far (in answer order).
 * Every Card is asked once in Quiz order; each Card first answered "didn't know it" is asked
 * exactly once more at the end, whatever the result.
 */
export const quizProgress = (cards: CardKey[], answers: QuizAnswer[]): QuizProgress => {
  const byCard = new Map<CardKey, Grade[]>()
  for (const answer of answers) {
    if (!cards.includes(answer.card)) continue
    byCard.set(answer.card, [...(byCard.get(answer.card) ?? []), answer.grade])
  }
  const gradesOf = (card: CardKey) => byCard.get(card) ?? []

  const unanswered = cards.find((card) => gradesOf(card).length === 0)
  const reaskCards = cards.filter((card) => gradesOf(card)[0] === 'didnt')
  const pendingReask = reaskCards.find((card) => gradesOf(card).length < 2)
  const reasksDone = reaskCards.length - reaskCards.filter((card) => gradesOf(card).length < 2).length

  const next = unanswered ?? pendingReask ?? null
  return {
    next,
    nextIsReask: !unanswered && !!pendingReask,
    answered: cards.filter((card) => gradesOf(card).length > 0).length,
    total: cards.length,
    reasks: reaskCards.length,
    reasksDone,
    complete: next === null,
  }
}
