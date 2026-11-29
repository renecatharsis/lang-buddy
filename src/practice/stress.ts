/**
 * Russian stress marks (ударение). The stress mark is the combining acute accent U+0301
 * placed after the stressed vowel: соба́ка. Editors may type an apostrophe instead.
 */

export const STRESS_MARK = '́'

const VOWELS = 'аеёиоуыэюяАЕЁИОУЫЭЮЯ'
const isVowel = (ch: string) => VOWELS.includes(ch)

/** Turns the typing shortcut (`соба'ка`, also ’ and ´) into a real stress mark and normalises the result. */
export const applyStressShortcut = (input: string): string =>
  input.normalize('NFC').replace(/([аеёиоуыэюяАЕЁИОУЫЭЮЯ])['’´]/g, `$1${STRESS_MARK}`)

/** Removes stress marks, e.g. for comparison or search. */
export const stripStress = (input: string): string => input.split(STRESS_MARK).join('')

/**
 * Checks that every Russian word carries its stress:
 * - a word with two or more vowels needs exactly one stress mark, or an ё (always stressed) and no mark
 * - a one-vowel word needs no mark (but may have one)
 * - a stress mark must follow a vowel
 * Hyphenated words (из-за́, кто́-нибудь) count as one word.
 * Returns an error message in German, or null when valid.
 */
export const validateStress = (input: string): string | null => {
  const words = input.match(/[\p{Script=Cyrillic}́]+(?:-[\p{Script=Cyrillic}́]+)*/gu) ?? []
  if (words.length === 0) return 'Die russische Form muss kyrillische Buchstaben enthalten.'

  for (const word of words) {
    const chars = [...word]
    let vowels = 0
    let marks = 0
    let yo = 0
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i]
      if (ch === STRESS_MARK) {
        if (i === 0 || !isVowel(chars[i - 1])) {
          return `„${word}“: Das Betonungszeichen muss direkt nach einem Vokal stehen.`
        }
        marks++
      } else if (isVowel(ch)) {
        vowels++
        if (ch === 'ё' || ch === 'Ё') yo++
      }
    }
    const stresses = marks + yo
    if (vowels >= 2 && stresses === 0) {
      return `„${word}“ hat keine Betonung. Setze ein Betonungszeichen, z. B. соба'ка.`
    }
    if (stresses > 1) {
      return `„${word}“ hat mehr als eine Betonung.`
    }
  }
  return null
}
