import { describe, expect, it } from 'vitest'
import { replayCard, retrievability } from '@/practice/fsrs'
import { berlinDay } from '@/practice/time'

const at = (iso: string) => new Date(iso)

describe('replayCard', () => {
  it('returns null without Reviews', async () => {
    expect(await replayCard('1:recognition', [])).toBeNull()
  })

  it('is deterministic and independent of the order Reviews arrive in', async () => {
    const reviews = [
      { answeredAt: at('2026-03-01T10:00:00Z'), grade: 'knew' as const },
      { answeredAt: at('2026-03-06T10:00:00Z'), grade: 'knew' as const },
      { answeredAt: at('2026-03-20T10:00:00Z'), grade: 'didnt' as const },
    ]
    const a = await replayCard('1:recognition', reviews)
    const b = await replayCard('1:recognition', [reviews[2], reviews[0], reviews[1]])
    expect(b).toEqual(a)
  })

  it('brings a forgotten Card back within minutes', async () => {
    const answeredAt = at('2026-03-01T10:00:00Z')
    const card = await replayCard('1:recall', [{ answeredAt, grade: 'didnt' }])
    const minutes = (new Date(card!.dueAt).getTime() - answeredAt.getTime()) / 60_000
    expect(minutes).toBeGreaterThan(0)
    expect(minutes).toBeLessThanOrEqual(10)
  })

  it('pushes a known Card out by days', async () => {
    const answeredAt = at('2026-03-01T10:00:00Z')
    const card = await replayCard('1:recall', [{ answeredAt, grade: 'knew' }])
    expect(new Date(card!.dueAt).getTime() - answeredAt.getTime()).toBeGreaterThan(86_400_000)
  })
})

describe('retrievability', () => {
  it('decreases over time', async () => {
    const card = await replayCard('1:recognition', [{ answeredAt: at('2026-03-01T10:00:00Z'), grade: 'knew' }])
    const soon = await retrievability(card!, at('2026-03-02T10:00:00Z'))
    const later = await retrievability(card!, at('2026-03-20T10:00:00Z'))
    expect(soon).toBeGreaterThan(later)
  })
})

describe('berlinDay', () => {
  it('switches day at midnight Europe/Berlin, not UTC', () => {
    expect(berlinDay(at('2026-03-10T22:59:00Z'))).toBe('2026-03-10')
    expect(berlinDay(at('2026-03-10T23:00:00Z'))).toBe('2026-03-11')
    expect(berlinDay(at('2026-07-10T21:59:00Z'))).toBe('2026-07-10')
    expect(berlinDay(at('2026-07-10T22:00:00Z'))).toBe('2026-07-11')
  })
})
