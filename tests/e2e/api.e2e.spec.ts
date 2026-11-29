import { expect, test } from '@playwright/test'
import { getPayload, type Payload } from 'payload'
import config from '../../src/payload.config.js'

const BASE = process.env.E2E_URL ?? 'http://localhost:3000'
const run = `${Date.now()}`
const email = `api-${run}@example.com`
let payload: Payload
let wordId: number

test.describe('Learner API', () => {
  test.beforeAll(async () => {
    payload = await getPayload({ config })
    wordId = (
      await payload.create({
        collection: 'words',
        data: { german: `der Hund ${run}`, russian: "соба'ка", transcription: 'sa-BA-ka' },
      })
    ).id
  })

  test.afterAll(async () => {
    await payload.delete({ collection: 'words', id: wordId })
    const learners = await payload.find({ collection: 'learners', where: { email: { equals: email } } })
    for (const learner of learners.docs) {
      await payload.delete({ collection: 'quizzes', where: { learner: { equals: learner.id } } })
      await payload.delete({ collection: 'learners', id: learner.id })
    }
  })

  test('requires a Learner', async ({ request }) => {
    expect((await request.post(`${BASE}/api/practice/quiz`)).status()).toBe(401)
    expect((await request.post(`${BASE}/api/practice/session`, { data: { email: 'nope' } })).status()).toBe(400)
  })

  test('runs a Quiz through the API', async ({ request }) => {
    const session = await request.post(`${BASE}/api/practice/session`, { data: { email: ` ${email.toUpperCase()} ` } })
    expect(session.ok()).toBe(true)
    expect(session.headers()['set-cookie']).toContain('HttpOnly')
    expect((await session.json()).email).toBe(email)

    const { quiz } = await (await request.post(`${BASE}/api/practice/quiz`)).json()
    const card = quiz.cards.find((c: { word: { id: number } }) => c.word.id === wordId)
    expect(card).toMatchObject({ key: `${wordId}:recognition`, word: { russian: 'соба́ка', transcription: 'sa-BA-ka' } })

    const review = {
      clientId: `api-${run}`,
      card: card.key,
      grade: 'knew',
      mode: 'quiz',
      quizId: quiz.id,
      answeredAt: new Date().toISOString(),
    }
    const saved = await (await request.post(`${BASE}/api/practice/reviews`, { data: { reviews: [review] } })).json()
    expect(saved.results[review.clientId]).toBe('saved')

    expect((await request.post(`${BASE}/api/practice/quiz/${quiz.id}/end`)).ok()).toBe(true)
    const home = await (await request.get(`${BASE}/`)).text()
    expect(home).toContain(email)

    expect((await request.delete(`${BASE}/api/practice/session`)).ok()).toBe(true)
    expect((await request.get(`${BASE}/api/practice/extra`)).status()).toBe(401)
  })
})
