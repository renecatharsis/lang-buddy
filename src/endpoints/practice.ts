import type { Endpoint, PayloadRequest } from 'payload'
import { clearLearnerCookie, learnerCookie, learnerIdFromCookieHeader } from '@/practice/learnerCookie'
import {
  endQuiz,
  extraPracticePool,
  findLearner,
  findOrCreateLearner,
  type IncomingReview,
  recordReviews,
  startQuiz,
} from '@/practice/service'

/**
 * Frontend API for Learners, mounted under /api/practice (kept apart from Payload's collection routes,
 * e.g. /api/reviews). A Learner is identified by the `lb_learner` cookie only;
 * access control is the reverse proxy's job (see CONTEXT.md).
 */

const json = (body: unknown, status = 200, headers?: HeadersInit) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

const currentLearner = async (req: PayloadRequest) => {
  const learner = await findLearner(req.payload, learnerIdFromCookieHeader(req.headers.get('cookie')))
  return learner
}

const withLearner =
  (handler: (req: PayloadRequest, learnerId: number) => Promise<Response>) => async (req: PayloadRequest) => {
    const learner = await currentLearner(req)
    if (!learner) return json({ error: 'Nicht angemeldet' }, 401, { 'Set-Cookie': clearLearnerCookie() })
    return handler(req, learner.id)
  }

const readJson = async (req: PayloadRequest): Promise<Record<string, unknown>> => {
  try {
    return (await req.json?.()) ?? {}
  } catch {
    return {}
  }
}

export const practiceEndpoints: Endpoint[] = [
  {
    path: '/practice/session',
    method: 'post',
    handler: async (req) => {
      const { email } = await readJson(req)
      if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
        return json({ error: 'Bitte eine gültige E-Mail-Adresse eingeben.' }, 400)
      }
      const learner = await findOrCreateLearner(req.payload, email)
      return json({ email: learner.email }, 200, { 'Set-Cookie': learnerCookie(learner.id, req.headers, req.url) })
    },
  },
  {
    path: '/practice/session',
    method: 'delete',
    handler: async () => json({ ok: true }, 200, { 'Set-Cookie': clearLearnerCookie() }),
  },
  {
    path: '/practice/quiz',
    method: 'post',
    handler: withLearner(async (req, learnerId) => {
      const quiz = await startQuiz(req.payload, learnerId, new Date())
      return json({ quiz })
    }),
  },
  {
    path: '/practice/quiz/:id/end',
    method: 'post',
    handler: withLearner(async (req, learnerId) => {
      const ok = await endQuiz(req.payload, learnerId, Number(req.routeParams?.id))
      return ok ? json({ ok: true }) : json({ error: 'Quiz nicht gefunden' }, 404)
    }),
  },
  {
    path: '/practice/reviews',
    method: 'post',
    handler: withLearner(async (req, learnerId) => {
      const { reviews } = await readJson(req)
      if (!Array.isArray(reviews) || reviews.length > 200) return json({ error: 'Ungültige Anfrage' }, 400)
      const results = await recordReviews(req.payload, learnerId, reviews as IncomingReview[])
      return json({ results })
    }),
  },
  {
    path: '/practice/extra',
    method: 'get',
    handler: withLearner(async (req, learnerId) => {
      const cards = await extraPracticePool(req.payload, learnerId, new Date())
      return json({ cards })
    }),
  },
]
