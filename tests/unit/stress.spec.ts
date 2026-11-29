import { describe, expect, it } from 'vitest'
import { applyStressShortcut, STRESS_MARK, stripStress, validateStress } from '@/practice/stress'

describe('applyStressShortcut', () => {
  it('turns an apostrophe after a vowel into a stress mark', () => {
    expect(applyStressShortcut("соба'ка")).toBe(`соба${STRESS_MARK}ка`)
  })

  it('keeps an already marked word unchanged', () => {
    expect(applyStressShortcut('соба́ка')).toBe('соба́ка')
  })

  it('handles every word of a phrase', () => {
    expect(applyStressShortcut("до'брый де'нь")).toBe('до́брый де́нь')
  })
})

describe('validateStress', () => {
  it.each(['соба́ка', 'дом', 'на', 'ёлка', 'из-за́', 'кто́-нибудь', 'До́брый ве́чер!', 'У меня́ есть соба́ка.'])(
    'accepts %s',
    (input) => expect(validateStress(input)).toBeNull(),
  )

  it.each([
    ['собака', 'keine Betonung'],
    ['со́ба́ка', 'mehr als eine'],
    ['ёлка́', 'mehr als eine'],
    ['соб́ака', 'nach einem Vokal'],
    ['добрый де́нь', 'keine Betonung'],
    ['Hund', 'kyrillische'],
  ])('rejects %s', (input, message) => {
    expect(validateStress(input)).toContain(message)
  })
})

describe('stripStress', () => {
  it('removes stress marks', () => expect(stripStress('соба́ка')).toBe('собака'))
})
