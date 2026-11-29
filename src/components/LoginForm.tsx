'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button, Panel } from './ui'

/** The Learner identifies once per device with their email. An unknown email creates a new Learner. */
export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const response = await fetch('/api/practice/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error)
      router.refresh()
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Keine Verbindung. Bitte später nochmal.')
      setBusy(false)
    }
  }

  return (
    <Panel className="my-auto">
      <h1 className="text-2xl font-semibold">Lang Buddy</h1>
      <p className="mt-1 text-slate-500">Russisch lernen. Mit welcher E-Mail-Adresse übst du?</p>
      <form onSubmit={submit} className="mt-5 space-y-3">
        <input
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="du@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-2xl border border-slate-300 bg-transparent px-4 py-3 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 dark:border-slate-700"
        />
        {error && <p className="text-sm text-bad">{error}</p>}
        <Button type="submit" disabled={busy}>
          {busy ? 'Einen Moment …' : 'Los geht’s'}
        </Button>
      </form>
      <p className="mt-4 text-xs text-slate-500">Kein Passwort nötig. Dieses Gerät merkt sich deine Adresse.</p>
    </Panel>
  )
}
