import { describe, expect, it } from 'vitest'
import { type QuizAnswer, quizProgress } from '@/practice/quizProgress'
import type { CardKey } from '@/practice/types'

const cards: CardKey[] = ['1:recognition', '2:recall', '3:recognition']

describe('quizProgress', () => {
  it('starts with the first Card', () => {
    expect(quizProgress(cards, [])).toMatchObject({ next: '1:recognition', answered: 0, total: 3, complete: false })
  })

  it('re-asks Cards answered "didn\'t know it" once, at the end, in Quiz order', () => {
    const answers: QuizAnswer[] = [
      { card: '1:recognition', grade: 'didnt' },
      { card: '2:recall', grade: 'knew' },
    ]
    expect(quizProgress(cards, answers)).toMatchObject({ next: '3:recognition', nextIsReask: false, reasks: 1 })

    answers.push({ card: '3:recognition', grade: 'didnt' })
    expect(quizProgress(cards, answers)).toMatchObject({ next: '1:recognition', nextIsReask: true, reasks: 2, reasksDone: 0 })

    answers.push({ card: '1:recognition', grade: 'didnt' })
    expect(quizProgress(cards, answers)).toMatchObject({ next: '3:recognition', nextIsReask: true, reasksDone: 1 })

    answers.push({ card: '3:recognition', grade: 'knew' })
    expect(quizProgress(cards, answers)).toMatchObject({ next: null, complete: true, answered: 3, reasksDone: 2 })
  })

  it('does not re-ask a second time when the re-ask fails again', () => {
    const answers = [
      { card: '1:recognition' as const, grade: 'didnt' as const },
      { card: '2:recall' as const, grade: 'knew' as const },
      { card: '3:recognition' as const, grade: 'knew' as const },
      { card: '1:recognition' as const, grade: 'didnt' as const },
    ]
    expect(quizProgress(cards, answers).complete).toBe(true)
  })

  it('ignores answers for Cards outside the Quiz', () => {
    expect(quizProgress(cards, [{ card: '9:recall', grade: 'knew' }]).answered).toBe(0)
  })

  it('treats an empty Quiz as complete', () => {
    expect(quizProgress([], []).complete).toBe(true)
  })
})
