'use client'

import { useEffect } from 'react'
import { flushReviews, onPendingChange } from '@/lib/reviewQueue'

const RETRY_MS = 15_000

/**
 * Sends Reviews left over from earlier visits and keeps retrying while some are pending.
 * Also registers the service worker that shows the offline page.
 */
export function QueueSync() {
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
    let pending = 0
    const flush = () => void flushReviews().catch(() => {})
    const unsubscribe = onPendingChange((count) => (pending = count))
    flush()
    const interval = window.setInterval(() => pending > 0 && flush(), RETRY_MS)
    window.addEventListener('online', flush)
    const onVisible = () => document.visibilityState === 'visible' && flush()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      unsubscribe()
      window.clearInterval(interval)
      window.removeEventListener('online', flush)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return null
}
