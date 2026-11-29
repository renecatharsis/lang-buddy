'use client'

import type { CardKey, Grade, PracticeMode } from '@/practice/types'

/**
 * Client-side queue of Reviews not yet confirmed by the server. Reviews are kept in IndexedDB so they survive
 * a lost connection and closing the app; they are sent again automatically. The server stores each Review once
 * (by clientId) and tells us which ones it rejected for good — those are dropped.
 */

export interface QueuedReview {
  clientId: string
  card: CardKey
  grade: Grade
  mode: PracticeMode
  quizId: number | null
  answeredAt: string
}

const DB_NAME = 'lang-buddy'
const STORE = 'pending-reviews'
const memoryFallback = new Map<string, QueuedReview>()
const listeners = new Set<(pending: number) => void>()

const openDb = (): Promise<IDBDatabase | null> =>
  new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'clientId' })
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })

let dbPromise: Promise<IDBDatabase | null> | undefined
const db = () => (dbPromise ??= openDb())

const tx = async <T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> => {
  const database = await db()
  if (!database) return null
  return new Promise((resolve) => {
    try {
      const request = run(database.transaction(STORE, mode).objectStore(STORE))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export const pendingReviews = async (): Promise<QueuedReview[]> => {
  const stored = (await tx<QueuedReview[]>('readonly', (store) => store.getAll())) ?? []
  const all = new Map([...stored, ...memoryFallback.values()].map((review) => [review.clientId, review]))
  return [...all.values()].sort((a, b) => a.answeredAt.localeCompare(b.answeredAt))
}

const notify = async () => {
  const count = (await pendingReviews()).length
  listeners.forEach((listener) => listener(count))
}

export const onPendingChange = (listener: (pending: number) => void) => {
  listeners.add(listener)
  void notify()
  return () => {
    listeners.delete(listener)
  }
}

const remove = async (clientId: string) => {
  memoryFallback.delete(clientId)
  await tx('readwrite', (store) => store.delete(clientId))
}

export const newClientId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`

export class NotSignedInError extends Error {}

let flushing: Promise<number> | null = null

/** Sends all pending Reviews. Resolves with the number still pending (0 = everything saved). */
export const flushReviews = (): Promise<number> =>
  (flushing ??= (async () => {
    try {
      const pending = await pendingReviews()
      if (pending.length === 0) return 0
      try {
        const response = await fetch('/api/practice/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ reviews: pending }),
        })
        if (response.status === 401) throw new NotSignedInError()
        if (!response.ok) return pending.length
        const { results } = (await response.json()) as { results: Record<string, 'saved' | 'rejected'> }
        for (const clientId of Object.keys(results)) await remove(clientId)
      } catch (error) {
        if (error instanceof NotSignedInError) throw error
        // offline or server unreachable: keep everything for the next attempt
      }
      return (await pendingReviews()).length
    } finally {
      flushing = null
      void notify()
    }
  })())

/** Queues a Review and tries to send it right away; never throws because of the network. */
export const submitReview = async (review: Omit<QueuedReview, 'clientId'>): Promise<void> => {
  const queued: QueuedReview = { ...review, clientId: newClientId() }
  const stored = await tx('readwrite', (store) => store.put(queued))
  if (stored === null) memoryFallback.set(queued.clientId, queued)
  void notify()
  void flushReviews().catch(() => {})
}
