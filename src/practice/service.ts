import type { Payload, Where } from 'payload'
import type { CardState, Quiz, Word } from '@/payload-types'
import { normalizeEmail } from '@/collections/Learners'
import { composeQuiz, type ScheduledCard } from './composeQuiz'
import { type FsrsCard, replayCard, retrievability } from './fsrs'
import { quizProgress } from './quizProgress'
import { berlinDay } from './time'
import {
  type CardKey,
  cardKey,
  type CardRef,
  type Direction,
  type Grade,
  NEW_CARDS_PER_DAY,
  parseCardKey,
  type PracticeMode,
  type WordId,
} from './types'

/** Everything the frontend needs to show one Card. */
export interface CardView {
  key: CardKey
  direction: Direction
  word: {
    id: WordId
    german: string
    russian: string
    transcription: string
    hint: string | null
    audioUrl: string | null
    exampleRu: string | null
    exampleDe: string | null
    articles: { id: number; title: string }[]
  }
}

export interface QuizView {
  id: number
  cards: CardView[]
  answers: { card: CardKey; grade: Grade }[]
}

const idOf = (value: number | { id: number } | null | undefined): number | null =>
  value == null ? null : typeof value === 'number' ? value : value.id

// ---------------------------------------------------------------------------------------------
// Learners

export const findOrCreateLearner = async (payload: Payload, email: string) => {
  const normalized = normalizeEmail(email)
  const existing = await payload.find({
    collection: 'learners',
    where: { email: { equals: normalized } },
    limit: 1,
  })
  if (existing.docs[0]) return existing.docs[0]
  return payload.create({ collection: 'learners', data: { email: normalized } })
}

export const findLearner = async (payload: Payload, id: number | null) => {
  if (id == null) return null
  return payload.findByID({ collection: 'learners', id, disableErrors: true })
}

// ---------------------------------------------------------------------------------------------
// Words

const toCardView = (ref: CardRef, word: Word): CardView => {
  const audio = typeof word.audio === 'object' && word.audio ? word.audio : null
  const articles = (word.articles?.docs ?? [])
    .map((article) => (typeof article === 'object' ? { id: article.id, title: article.title } : null))
    .filter((article): article is { id: number; title: string } => article !== null)
  return {
    key: cardKey(ref),
    direction: ref.direction,
    word: {
      id: word.id,
      german: word.german,
      russian: word.russian,
      transcription: word.transcription,
      hint: word.hint ?? null,
      audioUrl: audio?.url ?? null,
      exampleRu: word.exampleRu ?? null,
      exampleDe: word.exampleDe ?? null,
      articles,
    },
  }
}

/** Card views for the given Cards, in the same order; Cards of deleted Words are left out. */
const loadCardViews = async (payload: Payload, refs: CardRef[]): Promise<CardView[]> => {
  if (refs.length === 0) return []
  const ids = [...new Set(refs.map((ref) => ref.wordId))]
  const { docs } = await payload.find({
    collection: 'words',
    where: { id: { in: ids } },
    pagination: false,
    depth: 1,
    joins: { articles: { limit: 20, sort: 'title' } },
  })
  const byId = new Map(docs.map((word) => [word.id, word]))
  return refs.flatMap((ref) => {
    const word = byId.get(ref.wordId)
    return word ? [toCardView(ref, word)] : []
  })
}

// ---------------------------------------------------------------------------------------------
// Learner's progress

interface LearnerProgress {
  states: CardState[]
  wordsInOrder: WordId[]
}

const loadProgress = async (payload: Payload, learnerId: number): Promise<LearnerProgress> => {
  const [states, words] = await Promise.all([
    payload.find({
      collection: 'card-states',
      where: { learner: { equals: learnerId } },
      pagination: false,
      depth: 0,
    }),
    payload.find({
      collection: 'words',
      pagination: false,
      depth: 0,
      sort: ['createdAt', 'id'],
      select: { createdAt: true },
    }),
  ])
  const existing = new Set(words.docs.map((word) => word.id))
  return {
    // A state whose Word is gone (should not happen thanks to the delete hook) is ignored.
    states: states.docs.filter((state) => existing.has(idOf(state.word)!)),
    wordsInOrder: words.docs.map((word) => word.id),
  }
}

const refOfState = (state: CardState): CardRef => ({
  wordId: idOf(state.word)!,
  direction: state.direction,
})

const isDue = (state: CardState, now: Date) => !!state.dueAt && new Date(state.dueAt).getTime() <= now.getTime()

const newCardCandidates = ({ states, wordsInOrder }: LearnerProgress): CardRef[] => {
  const introduced = new Set(states.map((state) => cardKey(refOfState(state))))
  const recognitionKnown = new Set(
    states.filter((s) => s.direction === 'recognition' && s.knownOnce).map((s) => idOf(s.word)!),
  )
  return wordsInOrder.flatMap((wordId): CardRef[] => {
    if (!introduced.has(`${wordId}:recognition`)) return [{ wordId, direction: 'recognition' }]
    if (recognitionKnown.has(wordId) && !introduced.has(`${wordId}:recall`)) return [{ wordId, direction: 'recall' }]
    return []
  })
}

const introducedOn = (states: CardState[], day: string) => states.filter((s) => s.introducedDay === day).length

// ---------------------------------------------------------------------------------------------
// Quiz

/** The Learner's unfinished Quiz from today, if any. Unfinished Quizzes from earlier days are discarded. */
export const findOpenQuiz = async (payload: Payload, learnerId: number, now: Date): Promise<Quiz | null> => {
  const today = berlinDay(now)
  const { docs } = await payload.find({
    collection: 'quizzes',
    where: { learner: { equals: learnerId }, status: { equals: 'open' } },
    pagination: false,
    depth: 0,
    sort: '-createdAt',
  })
  const stale = docs.filter((quiz) => quiz.day !== today)
  await Promise.all(
    stale.map((quiz) => payload.update({ collection: 'quizzes', id: quiz.id, data: { status: 'ended' } })),
  )
  return docs.find((quiz) => quiz.day === today) ?? null
}

const quizCards = (quiz: Quiz): CardKey[] =>
  (Array.isArray(quiz.cards) ? quiz.cards : []).filter(
    (key): key is CardKey => typeof key === 'string' && parseCardKey(key) !== null,
  )

export const quizView = async (payload: Payload, quiz: Quiz): Promise<QuizView> => {
  const keys = quizCards(quiz)
  const [cards, reviews] = await Promise.all([
    loadCardViews(payload, keys.map((key) => parseCardKey(key)!)),
    payload.find({
      collection: 'reviews',
      where: { quiz: { equals: quiz.id } },
      pagination: false,
      depth: 0,
      sort: 'answeredAt',
    }),
  ])
  return {
    id: quiz.id,
    cards,
    answers: reviews.docs.map((review) => ({
      card: cardKey({ wordId: idOf(review.word)!, direction: review.direction }),
      grade: review.grade,
    })),
  }
}

/** Resumes today's unfinished Quiz, or composes a new one. Returns null when there is nothing to ask. */
export const startQuiz = async (
  payload: Payload,
  learnerId: number,
  now: Date,
  random: () => number = Math.random,
): Promise<QuizView | null> => {
  const open = await findOpenQuiz(payload, learnerId, now)
  if (open) return quizView(payload, open)

  const progress = await loadProgress(payload, learnerId)
  const scheduled: ScheduledCard[] = await Promise.all(
    progress.states
      .filter((state) => state.dueAt && state.fsrs)
      .map(async (state) => ({
        ...refOfState(state),
        dueAt: new Date(state.dueAt!),
        retrievability: await retrievability(state.fsrs as FsrsCard, now),
      })),
  )
  const cards = composeQuiz({
    now,
    scheduled,
    wordsInOrder: progress.wordsInOrder,
    recognitionKnown: new Set(
      progress.states.filter((s) => s.direction === 'recognition' && s.knownOnce).map((s) => idOf(s.word)!),
    ),
    newCardsIntroducedToday: introducedOn(progress.states, berlinDay(now)),
    random,
  })
  if (cards.length === 0) return null

  const quiz = await payload.create({
    collection: 'quizzes',
    data: { learner: learnerId, day: berlinDay(now), status: 'open', cards: cards.map(cardKey) },
  })
  return quizView(payload, quiz)
}

/** Ends a Quiz early. Reviews given so far keep their effect. */
export const endQuiz = async (payload: Payload, learnerId: number, quizId: number) => {
  const quiz = await payload.findByID({ collection: 'quizzes', id: quizId, depth: 0, disableErrors: true })
  if (!quiz || idOf(quiz.learner) !== learnerId) return false
  if (quiz.status === 'open') {
    await payload.update({ collection: 'quizzes', id: quizId, data: { status: 'ended' } })
  }
  return true
}

const markCompletedIfDone = async (payload: Payload, quiz: Quiz) => {
  if (quiz.status === 'completed') return
  const view = await quizView(payload, quiz)
  const progress = quizProgress(view.cards.map((card) => card.key), view.answers)
  if (progress.complete) {
    await payload.update({
      collection: 'quizzes',
      id: quiz.id,
      data: { status: 'completed', completedAt: new Date().toISOString() },
    })
  }
}

// ---------------------------------------------------------------------------------------------
// Reviews

export interface IncomingReview {
  clientId: string
  card: string
  grade: string
  mode: string
  quizId?: number | null
  answeredAt: string
}

export type ReviewResult = 'saved' | 'rejected'

/**
 * Stores Reviews idempotently (by clientId) and rebuilds the schedule of every affected Card.
 * A Review that can never be stored (unknown Word, foreign Quiz, malformed) is reported as rejected
 * so the client drops it instead of retrying forever.
 */
export const recordReviews = async (
  payload: Payload,
  learnerId: number,
  incoming: IncomingReview[],
): Promise<Record<string, ReviewResult>> => {
  const results: Record<string, ReviewResult> = {}
  const touchedCards = new Map<CardKey, CardRef>()
  const touchedQuizzes = new Map<number, Quiz>()

  for (const review of incoming) {
    const clientId = typeof review?.clientId === 'string' ? review.clientId.slice(0, 100) : ''
    if (!clientId) continue
    const ref = parseCardKey(String(review.card))
    const answeredAt = new Date(review.answeredAt)
    const grade = review.grade as Grade
    const mode = review.mode as PracticeMode
    if (
      !ref ||
      Number.isNaN(answeredAt.getTime()) ||
      !['knew', 'didnt'].includes(grade) ||
      !['quiz', 'extra'].includes(mode)
    ) {
      results[clientId] = 'rejected'
      continue
    }

    const duplicate = await payload.find({
      collection: 'reviews',
      where: { clientId: { equals: clientId } },
      limit: 1,
      depth: 0,
    })
    if (duplicate.docs[0]) {
      results[clientId] = 'saved'
      continue
    }

    const word = await payload.findByID({ collection: 'words', id: ref.wordId, depth: 0, disableErrors: true })
    if (!word) {
      results[clientId] = 'rejected'
      continue
    }

    let quizId: number | null = null
    if (mode === 'quiz') {
      const id = Number(review.quizId)
      const quiz =
        touchedQuizzes.get(id) ??
        (Number.isInteger(id)
          ? await payload.findByID({ collection: 'quizzes', id, depth: 0, disableErrors: true })
          : null)
      if (!quiz || idOf(quiz.learner) !== learnerId || !quizCards(quiz).includes(cardKey(ref))) {
        results[clientId] = 'rejected'
        continue
      }
      quizId = quiz.id
      touchedQuizzes.set(quiz.id, quiz)
    }

    await payload.create({
      collection: 'reviews',
      data: {
        clientId,
        learner: learnerId,
        word: ref.wordId,
        direction: ref.direction,
        grade,
        mode,
        quiz: quizId,
        answeredAt: answeredAt.toISOString(),
      },
    })
    results[clientId] = 'saved'
    touchedCards.set(cardKey(ref), ref)
  }

  for (const ref of touchedCards.values()) await rebuildCardState(payload, learnerId, ref)
  for (const quiz of touchedQuizzes.values()) await markCompletedIfDone(payload, quiz)
  return results
}

/** Rebuilds a Card's stored state from all its Reviews (FSRS from Quiz Reviews only). */
export const rebuildCardState = async (payload: Payload, learnerId: number, ref: CardRef) => {
  const where: Where = {
    learner: { equals: learnerId },
    word: { equals: ref.wordId },
    direction: { equals: ref.direction },
  }
  const [reviews, existing] = await Promise.all([
    payload.find({ collection: 'reviews', where, pagination: false, depth: 0, sort: 'answeredAt' }),
    payload.find({ collection: 'card-states', where, limit: 1, depth: 0 }),
  ])
  const quizReviews = reviews.docs
    .filter((review) => review.mode === 'quiz')
    .map((review) => ({ answeredAt: new Date(review.answeredAt), grade: review.grade }))
  const fsrs = await replayCard(cardKey(ref), quizReviews)
  if (!fsrs) return

  const data = {
    learner: learnerId,
    word: ref.wordId,
    direction: ref.direction,
    dueAt: new Date(fsrs.dueAt).toISOString(),
    introducedDay: berlinDay(quizReviews[0].answeredAt),
    knownOnce: reviews.docs.some((review) => review.grade === 'knew'),
    fsrs: JSON.parse(JSON.stringify(fsrs)),
  }
  if (existing.docs[0]) {
    await payload.update({ collection: 'card-states', id: existing.docs[0].id, data })
  } else {
    await payload.create({ collection: 'card-states', data })
  }
}

// ---------------------------------------------------------------------------------------------
// Extra Practice

/** All Cards eligible for Extra Practice: introduced in a Quiz and not Due. */
export const extraPracticePool = async (payload: Payload, learnerId: number, now: Date): Promise<CardView[]> => {
  const { states } = await loadProgress(payload, learnerId)
  const refs = states.filter((state) => !isDue(state, now)).map(refOfState)
  return loadCardViews(payload, refs)
}

// ---------------------------------------------------------------------------------------------
// Today

export interface TodayStats {
  quizzesCompleted: number
  quizReviews: number
  extraReviews: number
  /** Share of Quiz Reviews answered "knew it", null without Quiz Reviews today. */
  successRate: number | null
  dueNow: number
  newCardsLeft: number
}

export const todayStats = async (payload: Payload, learnerId: number, now: Date): Promise<TodayStats> => {
  const today = berlinDay(now)
  const since = new Date(now.getTime() - 36 * 3_600_000)
  const [progress, quizzes, reviews] = await Promise.all([
    loadProgress(payload, learnerId),
    payload.find({
      collection: 'quizzes',
      where: { learner: { equals: learnerId }, day: { equals: today }, status: { equals: 'completed' } },
      limit: 0,
      depth: 0,
    }),
    payload.find({
      collection: 'reviews',
      where: { learner: { equals: learnerId }, answeredAt: { greater_than_equal: since.toISOString() } },
      pagination: false,
      depth: 0,
      select: { grade: true, mode: true, answeredAt: true },
    }),
  ])
  const todays = reviews.docs.filter((review) => berlinDay(new Date(review.answeredAt)) === today)
  const quizReviews = todays.filter((review) => review.mode === 'quiz')
  const knew = quizReviews.filter((review) => review.grade === 'knew').length
  const allowance = Math.max(0, NEW_CARDS_PER_DAY - introducedOn(progress.states, today))

  return {
    quizzesCompleted: quizzes.totalDocs,
    quizReviews: quizReviews.length,
    extraReviews: todays.length - quizReviews.length,
    successRate: quizReviews.length ? knew / quizReviews.length : null,
    dueNow: progress.states.filter((state) => isDue(state, now)).length,
    newCardsLeft: Math.min(allowance, newCardCandidates(progress).length),
  }
}

