import { describe, expect, it } from 'vitest'
import { composeQuiz, type ScheduledCard } from '@/practice/composeQuiz'
import { cardKey } from '@/practice/types'

const now = new Date('2026-03-10T12:00:00Z')
const past = (hours: number) => new Date(now.getTime() - hours * 3_600_000)
const future = (hours: number) => new Date(now.getTime() + hours * 3_600_000)
const keepOrder = () => 0.999999 // shuffle with this RNG leaves the order intact

const scheduled = (wordId: number, direction: 'recognition' | 'recall', dueAt: Date, retrievability = 0.9): ScheduledCard => ({
  wordId,
  direction,
  dueAt,
  retrievability,
})

const compose = (overrides: Partial<Parameters<typeof composeQuiz>[0]> = {}) =>
  composeQuiz({
    now,
    scheduled: [],
    wordsInOrder: [],
    recognitionKnown: new Set(),
    newCardsIntroducedToday: 0,
    random: keepOrder,
    ...overrides,
  }).map(cardKey)

describe('composeQuiz', () => {
  it('takes due Cards first, lowest recall probability first', () => {
    const result = compose({
      scheduled: [scheduled(1, 'recognition', past(1), 0.8), scheduled(2, 'recognition', past(1), 0.3), scheduled(3, 'recognition', future(1), 0.1)],
      wordsInOrder: [1, 2, 3],
      newCardsIntroducedToday: 10,
    })
    expect(result).toEqual(['2:recognition', '1:recognition'])
  })

  it('caps a Quiz at 20 Cards', () => {
    const cards = Array.from({ length: 30 }, (_, i) => scheduled(i + 1, 'recognition', past(1)))
    expect(compose({ scheduled: cards, wordsInOrder: cards.map((c) => c.wordId) })).toHaveLength(20)
  })

  it('fills free slots with New Recognition Cards in the order Words were added', () => {
    const result = compose({ wordsInOrder: [5, 3, 9] })
    expect(result).toEqual(['5:recognition', '3:recognition', '9:recognition'])
  })

  it('respects the daily New Card limit across Quizzes', () => {
    const words = Array.from({ length: 15 }, (_, i) => i + 1)
    expect(compose({ wordsInOrder: words })).toHaveLength(10)
    expect(compose({ wordsInOrder: words, newCardsIntroducedToday: 7 })).toHaveLength(3)
    expect(compose({ wordsInOrder: words, newCardsIntroducedToday: 12 })).toHaveLength(0)
  })

  it('only offers a Recall Card once its Recognition Card was answered "knew it"', () => {
    const introduced = [scheduled(1, 'recognition', future(24)), scheduled(2, 'recognition', future(24))]
    const result = compose({ scheduled: introduced, wordsInOrder: [1, 2], recognitionKnown: new Set([2]) })
    expect(result).toEqual(['2:recall'])
  })

  it('never puts both Cards of a Word into one Quiz', () => {
    const result = compose({
      scheduled: [scheduled(1, 'recognition', past(2), 0.5), scheduled(1, 'recall', past(2), 0.4)],
      wordsInOrder: [1],
    })
    expect(result).toEqual(['1:recall'])
  })

  it('does not add a New Recall Card next to its due Recognition sibling', () => {
    const result = compose({
      scheduled: [scheduled(1, 'recognition', past(2))],
      wordsInOrder: [1],
      recognitionKnown: new Set([1]),
    })
    expect(result).toEqual(['1:recognition'])
  })

  it('returns an empty Quiz when nothing is due and no New Cards are left', () => {
    expect(compose({ scheduled: [scheduled(1, 'recognition', future(5))], wordsInOrder: [1] })).toEqual([])
  })

  it('shuffles the chosen Cards', () => {
    const words = [1, 2, 3, 4, 5]
    const sequence = [0.1, 0.7, 0.2, 0.5]
    let i = 0
    const result = compose({ wordsInOrder: words, random: () => sequence[i++ % sequence.length] })
    expect(result).toHaveLength(5)
    expect(result).not.toEqual(words.map((w) => `${w}:recognition`))
    expect([...result].sort()).toEqual(words.map((w) => `${w}:recognition`).sort())
  })
})
