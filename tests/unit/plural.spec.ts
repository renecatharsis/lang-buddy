import { describe, expect, it } from 'vitest'
import { plural } from '@/lib/plural'

describe('plural', () => {
  it('uses the singular for exactly one', () => {
    expect(plural(1, 'Karte', 'Karten')).toBe('Karte')
  })

  it('uses the plural for zero and for more than one', () => {
    expect(plural(0, 'Karte', 'Karten')).toBe('Karten')
    expect(plural(2, 'Karte', 'Karten')).toBe('Karten')
    expect(plural(17, 'Karte', 'Karten')).toBe('Karten')
  })
})
