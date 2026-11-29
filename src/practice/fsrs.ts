import { DefaultScheduler, Rating } from 'ts-fsrs'
import { type CardKey, type Grade } from './types'

/** FSRS-7 with default parameters and 90% target retention (see docs/adr/0001). */
const createScheduler = () => DefaultScheduler({ version: 'FSRS-7', desiredRetention: 0.9, enableFuzz: true })

type Scheduler = Awaited<ReturnType<typeof createScheduler>>

/**
 * The FSRS-7 card state as stored in CardState.fsrs. ts-fsrs 6.0.1's generated types disagree with each other
 * about `stabilityFast` (present at runtime, missing from some result types), so we keep our own shape and
 * cast at the library boundary.
 */
export interface FsrsCard {
  cardId: string | number
  dueAt: Date | string
  lastReviewAt: Date | string | null
  stability: number
  stabilityFast: number
  difficulty: number
  reps: number
  lapses: number
  [field: string]: unknown
}
type ReviewCard = Parameters<Scheduler['review']>[0]['card']
type MemoryState = Parameters<Scheduler['model']['forgettingCurve']>[0]

let schedulerPromise: Promise<Scheduler> | undefined

export const getScheduler = (): Promise<Scheduler> => (schedulerPromise ??= createScheduler())

export interface SchedulingReview {
  answeredAt: Date
  grade: Grade
}

/**
 * Rebuilds a Card's FSRS state by replaying its schedule-affecting (Quiz) Reviews in answer order.
 * Deterministic: the fuzz seed derives from the card id, so replaying the same Reviews yields the same schedule.
 */
export const replayCard = async (card: CardKey, reviews: SchedulingReview[]): Promise<FsrsCard | null> => {
  if (reviews.length === 0) return null
  const scheduler = await getScheduler()
  const ordered = [...reviews].sort((a, b) => a.answeredAt.getTime() - b.answeredAt.getTime())
  let state = scheduler.newCard({ now: ordered[0].answeredAt, cardId: card }) as unknown as ReviewCard
  for (const review of ordered) {
    const grade = review.grade === 'knew' ? Rating.Good : Rating.Again
    state = scheduler.review({ card: state, grade, now: review.answeredAt }).card as unknown as ReviewCard
  }
  return state as unknown as FsrsCard
}

/** Chance (0..1) that the Learner recalls the Card at `now`. */
export const retrievability = async (card: FsrsCard, now: Date): Promise<number> => {
  if (!card.lastReviewAt) return 0
  const scheduler = await getScheduler()
  const elapsed = Math.max(0, scheduler.chrono.difference(new Date(card.lastReviewAt), now))
  return scheduler.model.forgettingCurve(card as unknown as MemoryState, elapsed)
}
