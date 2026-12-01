'use client'

import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { preloadAudio } from '@/lib/audioCache'
import { plural } from '@/lib/plural'
import { flushReviews, NotSignedInError, onPendingChange, submitReview } from '@/lib/reviewQueue'
import { quizProgress, type QuizAnswer } from '@/practice/quizProgress'
import type { QuizView } from '@/practice/service'
import type { Grade } from '@/practice/types'
import { CardFace } from './CardFace'
import { Button, LinkButton, Panel, TopBar } from './ui'

type Phase =
  | { name: 'loading' }
  | { name: 'unsaved'; pending: number }
  | { name: 'offline' }
  | { name: 'empty' }
  | { name: 'running'; quiz: QuizView }

/** Starts or resumes a Quiz and downloads everything it needs. */
const loadQuiz = async (): Promise<Phase | 'signed-out'> => {
  try {
    // A new Quiz only starts from a complete state: unsaved Reviews go first.
    const stillPending = await flushReviews()
    if (stillPending > 0) return { name: 'unsaved', pending: stillPending }

    const response = await fetch('/api/practice/quiz', { method: 'POST' })
    if (response.status === 401) return 'signed-out'
    if (!response.ok) throw new Error()
    const { quiz } = (await response.json()) as { quiz: QuizView | null }
    if (!quiz) return { name: 'empty' }
    await preloadAudio(quiz.cards.map((card) => card.word.audioUrl))
    return { name: 'running', quiz }
  } catch (error) {
    if (error instanceof NotSignedInError) return 'signed-out'
    return { name: 'offline' }
  }
}

/**
 * Runs a Quiz. Everything the Quiz needs (Cards and audio) is loaded when it starts; from then on it runs in
 * the browser, and every answer goes through the offline-safe review queue.
 */
export function QuizRunner() {
  const router = useRouter()
  const [phase, setPhase] = useState<Phase>({ name: 'loading' })
  const [answers, setAnswers] = useState<QuizAnswer[]>([])
  const [revealed, setRevealed] = useState(false)
  const [pending, setPending] = useState(0)
  const [retrying, setRetrying] = useState(false)

  useEffect(() => onPendingChange(setPending), [])

  const apply = useCallback(
    (next: Phase | 'signed-out') => {
      if (next === 'signed-out') return router.replace('/')
      if (next.name === 'running') {
        setAnswers(next.quiz.answers)
        setRevealed(false)
      }
      setPhase(next)
    },
    [router],
  )

  const start = useCallback(() => loadQuiz().then(apply), [apply])

  useEffect(() => {
    let active = true
    loadQuiz().then((next) => active && apply(next))
    return () => {
      active = false
    }
  }, [apply])

  const quiz = phase.name === 'running' ? phase.quiz : null
  const cardsByKey = useMemo(() => new Map(quiz?.cards.map((card) => [card.key, card])), [quiz])
  const progress = quiz ? quizProgress(quiz.cards.map((card) => card.key), answers) : null
  const current = progress?.next ? cardsByKey.get(progress.next) : undefined

  const grade = (value: Grade) => {
    if (!quiz || !current) return
    void submitReview({
      card: current.key,
      grade: value,
      mode: 'quiz',
      quizId: quiz.id,
      answeredAt: new Date().toISOString(),
    })
    setAnswers((previous) => [...previous, { card: current.key, grade: value }])
    setRevealed(false)
  }

  const end = async () => {
    if (!quiz) return
    if (!window.confirm('Quiz beenden? Deine bisherigen Antworten bleiben gespeichert.')) return
    await fetch(`/api/practice/quiz/${quiz.id}/end`, { method: 'POST' }).catch(() => {})
    router.push('/')
  }

  const retry = async () => {
    setRetrying(true)
    await flushReviews().catch(() => {})
    setRetrying(false)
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
        <p className="m-auto text-slate-500">Quiz wird vorbereitet …</p>
      </>
    )
  }

  if (phase.name === 'unsaved' || phase.name === 'offline') {
    return (
      <>
        <TopBar>{back}</TopBar>
        <Panel className="my-auto space-y-4 text-center">
          <p className="text-lg font-semibold">Offline – bitte später nochmal</p>
          <p className="text-slate-500">
            {phase.name === 'unsaved'
              ? `${phase.pending} ${plural(phase.pending, 'Antwort ist', 'Antworten sind')} noch nicht gespeichert. Ein neues Quiz startet erst, wenn sie gespeichert ${plural(phase.pending, 'ist', 'sind')}.`
              : 'Für den Start eines Quiz brauchst du eine Verbindung.'}
          </p>
          <Button
            onClick={() => {
              setPhase({ name: 'loading' })
              void start()
            }}
          >
            Erneut versuchen
          </Button>
        </Panel>
      </>
    )
  }

  if (phase.name === 'empty') {
    return (
      <>
        <TopBar>{back}</TopBar>
        <Panel className="my-auto space-y-4 text-center">
          <p className="text-2xl">Heute nichts mehr fällig 🎉</p>
          <p className="text-slate-500">Alle fälligen Karten sind erledigt und die neuen Karten für heute aufgebraucht.</p>
          <LinkButton href="/extra">Extra-Übung</LinkButton>
          <LinkButton href="/" variant="secondary">
            Zum Start
          </LinkButton>
        </Panel>
      </>
    )
  }

  if (!progress || !current) {
    return (
      <>
        <TopBar>{back}</TopBar>
        <Panel className="my-auto space-y-4 text-center">
          <p className="text-2xl font-semibold">Quiz geschafft! 🎉</p>
          <p className="text-slate-500">
            {progress?.total} {plural(progress?.total ?? 0, 'Karte', 'Karten')}
            {progress && progress.reasks > 0 ? `, davon ${progress.reasks} wiederholt` : ''}.
          </p>
          {pending > 0 && (
            <div className="space-y-3 rounded-2xl bg-amber-50 p-4 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
              <p>
                {pending} {plural(pending, 'Antwort konnte', 'Antworten konnten')} noch nicht gespeichert werden. Sie{' '}
                {plural(pending, 'wird', 'werden')} automatisch erneut gesendet.
              </p>
              <Button variant="secondary" onClick={() => void retry()} disabled={retrying}>
                {retrying ? 'Sende …' : 'Erneut versuchen'}
              </Button>
            </div>
          )}
          <LinkButton href="/">Zum Start</LinkButton>
          <LinkButton href="/extra" variant="secondary">
            Extra-Übung
          </LinkButton>
        </Panel>
      </>
    )
  }

  return (
    <>
      <TopBar
        right={
          <Button variant="ghost" onClick={() => void end()}>
            Beenden
          </Button>
        }
      >
        <span className="text-sm font-medium tabular-nums">
          {Math.min(progress.answered + (progress.nextIsReask ? 0 : 1), progress.total)} / {progress.total}
          {progress.reasks > 0 && <span className="text-slate-500"> +{progress.reasks}</span>}
        </span>
      </TopBar>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-accent transition-all"
          style={{
            width: `${((progress.answered + progress.reasksDone) / Math.max(1, progress.total + progress.reasks)) * 100}%`,
          }}
        />
      </div>
      <CardFace
        key={`${current.key}-${answers.length}`}
        card={current}
        revealed={revealed}
        onReveal={() => setRevealed(true)}
        onGrade={grade}
        badge={progress.nextIsReask ? 'Wiederholung' : undefined}
      />
      {pending > 0 && <p className="mt-3 text-center text-xs text-slate-500">{pending} {plural(pending, 'Antwort wartet', 'Antworten warten')} auf Verbindung …</p>}
    </>
  )
}
