import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import config from '@/payload.config'
import { extraPracticePool, findOrCreateLearner, recordReviews, startQuiz, todayStats } from '@/practice/service'

let payload: Payload
const run = `${Date.now()}`
const email = `Int-Test-${run}@Example.com`
const wordIds: number[] = []
let learnerId: number

const answer = (card: string, grade: 'knew' | 'didnt', quizId: number | null, answeredAt: Date, mode = 'quiz') => ({
  clientId: `${run}-${card}-${answeredAt.getTime()}-${mode}`,
  card,
  grade,
  mode,
  quizId,
  answeredAt: answeredAt.toISOString(),
})

describe('practice service', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    for (const [german, russian] of [
      ['der Hund', "соба'ка"],
      ['die Katze', "ко'шка"],
      ['das Haus', 'дом'],
    ]) {
      const word = await payload.create({
        collection: 'words',
        data: { german: `${german} ${run}`, russian, transcription: 'test' },
      })
      wordIds.push(word.id)
    }
    learnerId = (await findOrCreateLearner(payload, email)).id
  })

  afterAll(async () => {
    for (const id of wordIds) await payload.delete({ collection: 'words', id }).catch(() => {})
    await payload.delete({ collection: 'quizzes', where: { learner: { equals: learnerId } } })
    await payload.delete({ collection: 'learners', id: learnerId })
  })

  it('stores Russian with a real stress mark and rejects missing stress', async () => {
    const word = await payload.findByID({ collection: 'words', id: wordIds[0] })
    expect(word.russian).toBe('соба́ка')
    await expect(
      payload.create({ collection: 'words', data: { german: 'x', russian: 'собака', transcription: 'x' } }),
    ).rejects.toThrow()
  })

  it('identifies Learners case-insensitively', async () => {
    expect((await findOrCreateLearner(payload, email.toUpperCase())).id).toBe(learnerId)
  })

  it('runs a Quiz end to end', async () => {
    const now = new Date()
    const quiz = await startQuiz(payload, learnerId, now)
    const ours = quiz!.cards.filter((card) => wordIds.includes(card.word.id))
    expect(ours.map((card) => card.direction)).toEqual(['recognition', 'recognition', 'recognition'])

    // Starting again resumes the same unfinished Quiz.
    expect((await startQuiz(payload, learnerId, now))!.id).toBe(quiz!.id)

    const t = (offset: number) => new Date(now.getTime() + offset * 1000)
    const reviews = quiz!.cards.map((card, i) =>
      answer(card.key, card.word.id === wordIds[0] ? 'didnt' : 'knew', quiz!.id, t(i)),
    )
    // Sent twice: stored once.
    const first = await recordReviews(payload, learnerId, reviews)
    const second = await recordReviews(payload, learnerId, reviews)
    expect(Object.values(first).every((r) => r === 'saved')).toBe(true)
    expect(second).toEqual(first)

    const failedKey = `${wordIds[0]}:recognition`
    let stored = await payload.findByID({ collection: 'quizzes', id: quiz!.id })
    expect(stored.status).toBe('open') // re-ask still pending

    await recordReviews(payload, learnerId, [answer(failedKey, 'knew', quiz!.id, t(100))])
    stored = await payload.findByID({ collection: 'quizzes', id: quiz!.id })
    expect(stored.status).toBe('completed')

    const states = await payload.find({ collection: 'card-states', where: { learner: { equals: learnerId } }, depth: 0 })
    expect(states.docs.filter((s) => wordIds.includes(s.word as number))).toHaveLength(3)

    const stats = await todayStats(payload, learnerId, t(101))
    expect(stats.quizzesCompleted).toBe(1)
    expect(stats.quizReviews).toBe(quiz!.cards.length + 1)
  })

  it('rejects Reviews for Cards outside the Quiz or of unknown Words', async () => {
    const quiz = await payload.find({ collection: 'quizzes', where: { learner: { equals: learnerId } } })
    const results = await recordReviews(payload, learnerId, [
      answer(`${wordIds[0]}:recall`, 'knew', quiz.docs[0].id, new Date()),
      answer('999999999:recognition', 'knew', null, new Date(), 'extra'),
    ])
    expect(Object.values(results)).toEqual(['rejected', 'rejected'])
  })

  it('offers introduced, not-due Cards for Extra Practice without changing their schedule', async () => {
    const later = new Date(Date.now() + 30 * 60_000) // the failed Card's relearning step is over by then
    const pool = await extraPracticePool(payload, learnerId, new Date())
    const keys = pool.map((card) => card.key)
    expect(keys).toContain(`${wordIds[1]}:recognition`)

    const before = await payload.find({ collection: 'card-states', where: { word: { equals: wordIds[1] } } })
    await recordReviews(payload, learnerId, [answer(`${wordIds[1]}:recognition`, 'didnt', null, later, 'extra')])
    const after = await payload.find({ collection: 'card-states', where: { word: { equals: wordIds[1] } } })
    expect(after.docs[0].dueAt).toBe(before.docs[0].dueAt)
  })

  it('unlocks Recall after Recognition was known, and deletes progress with the Word', async () => {
    const quiz = await startQuiz(payload, learnerId, new Date(Date.now() + 60_000))
    const keys = quiz?.cards.map((card) => card.key) ?? []
    expect(keys).toContain(`${wordIds[1]}:recall`)

    await payload.delete({ collection: 'words', id: wordIds[1] })
    const left = await payload.find({ collection: 'reviews', where: { word: { equals: wordIds[1] } } })
    expect(left.totalDocs).toBe(0)
  })
})
