import { expect, test } from '@playwright/test'
import { getPayload, type Payload } from 'payload'
import config from '../../src/payload.config.js'
import { ALPHABET_SEED } from '../../src/globals/alphabetSeed.js'

const BASE = process.env.E2E_URL ?? 'http://localhost:3000'
const SHOTS = process.env.E2E_SCREENSHOTS
const run = `${Date.now()}`
const email = `e2e-${run}@example.com`

let payload: Payload
const wordIds: number[] = []
let articleId: number

const paragraph = (text: string) => ({
  type: 'paragraph',
  version: 1,
  direction: 'ltr' as const,
  format: '' as const,
  indent: 0,
  textFormat: 0,
  children: [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }],
})

test.describe('Practising', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    for (const [german, russian, transcription, hint] of [
      ['der Hund', "соба'ка", 'sa-BA-ka', null],
      ['die Bank', "скамья'", 'skam-YA', 'Sitzmöbel'],
      ['Guten Tag', "До'брый де'нь", 'DOB-ryj DEN', null],
    ]) {
      const word = await payload.create({
        collection: 'words',
        data: { german: `${german} ${run}`, russian: russian!, transcription: transcription!, hint, exampleRu: "У меня' есть соба'ка.", exampleDe: 'Ich habe einen Hund.' },
      })
      wordIds.push(word.id)
    }
    const article = await payload.create({
      collection: 'articles',
      data: {
        title: `Akanje ${run}`,
        category: 'aussprache',
        relatedWords: [wordIds[0]],
        content: {
          root: {
            type: 'root',
            version: 1,
            direction: 'ltr',
            format: '',
            indent: 0,
            children: [paragraph('Unbetontes о wird wie a gesprochen: соба́ка → sa-BA-ka.')],
          },
        },
      },
    })
    articleId = article.id

    // Migrations seed the Alphabet; a dev database created by schema push starts empty.
    const alphabet = await payload.findGlobal({ slug: 'alphabet' })
    if (!alphabet.letters?.length) await payload.updateGlobal({ slug: 'alphabet', data: { letters: ALPHABET_SEED } })
  })

  test.afterAll(async () => {
    await payload.delete({ collection: 'articles', id: articleId })
    for (const id of wordIds) await payload.delete({ collection: 'words', id })
    const learner = await payload.find({ collection: 'learners', where: { email: { equals: email } } })
    for (const doc of learner.docs) {
      await payload.delete({ collection: 'quizzes', where: { learner: { equals: doc.id } } })
      await payload.delete({ collection: 'learners', id: doc.id })
    }
  })

  test('signs in, runs a Quiz with a re-ask, and looks up an Article', async ({ page }) => {
    const shot = async (name: string) => SHOTS && (await page.screenshot({ path: `${SHOTS}/${name}.png` }))

    await page.goto(BASE)
    await shot('01-login')
    await page.getByPlaceholder('du@example.com').fill(email.toUpperCase())
    await page.getByRole('button', { name: /Los geht/ }).click()
    await expect(page.getByText(email)).toBeVisible()
    await shot('02-home')

    await page.getByRole('link', { name: /Quiz starten/ }).click()
    const reveal = page.getByRole('button', { name: 'Zeigen' })
    await expect(reveal).toBeVisible()
    await shot('03-prompt')

    const total = Number((await page.getByText(/^\d+ \/ \d+/).textContent())!.split('/')[1].trim().split(' ')[0])
    expect(total).toBeGreaterThanOrEqual(3)

    // First Card: didn't know → it comes back once at the end.
    await reveal.click()
    await shot('04-answer')
    await page.getByRole('button', { name: 'Nicht gewusst' }).click()
    for (let i = 1; i < total; i++) {
      await page.getByRole('button', { name: 'Zeigen' }).click()
      await page.getByRole('button', { name: 'Gewusst', exact: true }).click()
    }
    await expect(page.getByText('Wiederholung')).toBeVisible()
    await shot('05-reask')
    await page.getByRole('button', { name: 'Zeigen' }).click()
    await page.getByRole('button', { name: 'Gewusst', exact: true }).click()
    await expect(page.getByText('Quiz geschafft!')).toBeVisible()
    await shot('06-done')

    await page.getByRole('link', { name: 'Zum Start' }).click()
    await expect(page.getByText('Quiz abgeschlossen')).toBeVisible()
    await shot('07-home-after')

    await page.getByRole('link', { name: /Nachschlagen/ }).click()
    await page.getByText('Alphabet', { exact: true }).click()
    const zhe = page.getByRole('listitem').filter({ hasText: 'Ж ж' })
    await expect(zhe).toContainText('Sch (stimmhaft)')
    await shot('08-alphabet')
    await page.getByPlaceholder('Suchen …').fill('собака')
    await page.getByRole('link', { name: `Akanje ${run}` }).click()
    await expect(page.getByText('Unbetontes о wird wie a gesprochen')).toBeVisible()
    await shot('08-article')
  })

  test('Extra Practice shows already introduced Cards', async ({ page }) => {
    const shot = async (name: string) => SHOTS && (await page.screenshot({ path: `${SHOTS}/${name}.png` }))
    await page.goto(BASE)
    await page.getByPlaceholder('du@example.com').fill(email)
    await page.getByRole('button', { name: /Los geht/ }).click()
    await page.getByRole('link', { name: /Extra-Übung/ }).click()
    await page.getByRole('button', { name: 'Zeigen' }).click()
    await shot('09-extra')
    await page.getByRole('button', { name: 'Gewusst', exact: true }).click()
    await expect(page.getByText('1 / 1')).toBeVisible()
  })
})
