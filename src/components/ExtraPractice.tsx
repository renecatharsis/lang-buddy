'use client'

import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { preloadAudio } from '@/lib/audioCache'
import { plural } from '@/lib/plural'
import { onPendingChange, submitReview } from '@/lib/reviewQueue'
import { nextExtraCard } from '@/practice/extraPractice'
import type { CardView } from '@/practice/service'
import type { CardKey, Grade } from '@/practice/types'
import { CardFace } from './CardFace'
import { Button, LinkButton, Panel, TopBar } from './ui'

type Phase = { name: 'loading' } | { name: 'offline' } | { name: 'empty' } | { name: 'running'; pool: CardView[] }

const loadPool = async (): Promise<Phase | 'signed-out'> => {
  try {
    const response = await fetch('/api/practice/extra')
    if (response.status === 401) return 'signed-out'
    if (!response.ok) throw new Error()
    const { cards } = (await response.json()) as { cards: CardView[] }
    if (cards.length === 0) return { name: 'empty' }
    await preloadAudio(cards.map((card) => card.word.audioUrl))
    return { name: 'running', pool: cards }
  } catch {
    return { name: 'offline' }
  }
}

/** Endless practice with random, already introduced, not-due Cards. Never changes the schedule. */
export function ExtraPractice() {
  const router = useRouter()
  const [phase, setPhase] = useState<Phase>({ name: 'loading' })
  const [shown, setShown] = useState<CardKey[]>([])
  const [current, setCurrent] = useState<CardKey | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [stats, setStats] = useState({ knew: 0, total: 0 })
  const [pending, setPending] = useState(0)

  useEffect(() => onPendingChange(setPending), [])

  const apply = useCallback(
    (next: Phase | 'signed-out') => {
      if (next === 'signed-out') return router.replace('/')
      if (next.name === 'running') {
        const first = nextExtraCard(next.pool.map((card) => card.key), [])
        setCurrent(first)
        setShown(first ? [first] : [])
      }
      setPhase(next)
    },
    [router],
  )

  const load = useCallback(() => loadPool().then(apply), [apply])

  useEffect(() => {
    let active = true
    loadPool().then((next) => active && apply(next))
    return () => {
      active = false
    }
  }, [apply])

  const pool = phase.name === 'running' ? phase.pool : null
  const byKey = useMemo(() => new Map(pool?.map((card) => [card.key, card])), [pool])
  const card = current ? byKey.get(current) : undefined

  const grade = (value: Grade) => {
    if (!pool || !card) return
    void submitReview({ card: card.key, grade: value, mode: 'extra', quizId: null, answeredAt: new Date().toISOString() })
    setStats((s) => ({ knew: s.knew + (value === 'knew' ? 1 : 0), total: s.total + 1 }))
    const next = nextExtraCard(pool.map((c) => c.key), shown)
    setCurrent(next)
    if (next) setShown((previous) => [...previous, next])
    setRevealed(false)
  }

  const back = (
    <LinkButton href="/" variant="ghost">
      <ArrowLeft className="size-4" /> Start
    </LinkButton>
  )

  if (phase.name === 'loading') {
    return (
      <>
        <TopBar>{back}</TopBar>
        <p className="m-auto text-slate-500">Lädt …</p>
      </>
    )
  }
  if (phase.name === 'offline') {
    return (
      <>
        <TopBar>{back}</TopBar>
        <Panel className="my-auto space-y-4 text-center">
          <p className="text-lg font-semibold">Offline – bitte später nochmal</p>
          <Button
            onClick={() => {
              setPhase({ name: 'loading' })
              void load()
            }}
          >
            Erneut versuchen
          </Button>
        </Panel>
      </>
    )
  }
  if (phase.name === 'empty' || !card) {
    return (
      <>
        <TopBar>{back}</TopBar>
        <Panel className="my-auto space-y-4 text-center">
          <p className="text-lg font-semibold">Mach zuerst ein Quiz</p>
          <p className="text-slate-500">
            In der Extra-Übung kommen nur Karten vor, die du schon im Quiz hattest und die gerade nicht fällig sind.
          </p>
          <LinkButton href="/quiz">Quiz starten</LinkButton>
        </Panel>
      </>
    )
  }

  return (
    <>
      <TopBar
        right={
          <LinkButton href="/" variant="ghost">
            Beenden
          </LinkButton>
        }
      >
        <span className="text-sm font-medium">
          Extra-Übung · <span className="tabular-nums">{stats.knew} / {stats.total}</span> gewusst
        </span>
      </TopBar>
      <CardFace key={`${card.key}-${stats.total}`} card={card} revealed={revealed} onReveal={() => setRevealed(true)} onGrade={grade} />
      {pending > 0 && <p className="mt-3 text-center text-xs text-slate-500">{pending} {plural(pending, 'Antwort wartet', 'Antworten warten')} auf Verbindung …</p>}
    </>
  )
}
