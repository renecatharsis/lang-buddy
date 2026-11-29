import { describe, expect, it } from 'vitest'
import { nextExtraCard } from '@/practice/extraPractice'
import type { CardKey } from '@/practice/types'

const pool = (count: number): CardKey[] => Array.from({ length: count }, (_, i) => `${i + 1}:recognition` as CardKey)

describe('nextExtraCard', () => {
  it('returns null for an empty pool', () => {
    expect(nextExtraCard([], [])).toBeNull()
  })

  it('does not repeat a Card within the last 10 shown', () => {
    const cards = pool(15)
    const shown: CardKey[] = []
    for (let i = 0; i < 200; i++) {
      const next = nextExtraCard(cards, shown)!
      expect(shown.slice(-10)).not.toContain(next)
      shown.push(next)
    }
  })

  it('treats siblings as the same Word', () => {
    const cards: CardKey[] = ['1:recognition', '1:recall', '2:recognition']
    expect(nextExtraCard(cards, ['1:recognition'], () => 0)).toBe('2:recognition')
  })

  it('shrinks the gap for a small pool so practice never gets stuck', () => {
    const cards = pool(3)
    const shown: CardKey[] = []
    for (let i = 0; i < 30; i++) {
      const next = nextExtraCard(cards, shown)
      expect(next).not.toBeNull()
      expect(next).not.toBe(shown.at(-1))
      shown.push(next!)
    }
  })

  it('works with a single Card', () => {
    expect(nextExtraCard(['1:recall'], ['1:recall'])).toBe('1:recall')
  })
})
