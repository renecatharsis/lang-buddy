import { BookOpen, Dumbbell, Play } from 'lucide-react'
import { LoginForm } from '@/components/LoginForm'
import { LogoutButton } from '@/components/LogoutButton'
import { LinkButton, Panel, TopBar } from '@/components/ui'
import { currentLearner } from '@/lib/currentLearner'
import { plural } from '@/lib/plural'
import { findOpenQuiz, todayStats } from '@/practice/service'

export const dynamic = 'force-dynamic'

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  )
}

export default async function HomePage() {
  const { payload, learner } = await currentLearner()
  if (!learner) return <LoginForm />

  const now = new Date()
  const [stats, openQuiz] = await Promise.all([todayStats(payload, learner.id, now), findOpenQuiz(payload, learner.id, now)])

  return (
    <>
      <TopBar right={<LogoutButton />}>
        <span className="text-sm text-slate-500">{learner.email}</span>
      </TopBar>

      <h1 className="mb-4 text-3xl font-semibold">Привет! 👋</h1>

      <Panel>
        <h2 className="mb-3 font-semibold">Heute</h2>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Fällig" value={stats.dueNow} />
          <Stat label={plural(stats.newCardsLeft, 'Neue Karte übrig', 'Neue Karten übrig')} value={stats.newCardsLeft} />
          <Stat label="Quiz abgeschlossen" value={stats.quizzesCompleted} />
          <Stat
            label={`Erfolgsquote (${stats.quizReviews} ${plural(stats.quizReviews, 'Antwort', 'Antworten')})`}
            value={stats.successRate === null ? '–' : `${Math.round(stats.successRate * 100)} %`}
          />
        </div>
        {stats.extraReviews > 0 && (
          <p className="mt-3 text-xs text-slate-500">
            Dazu {stats.extraReviews} {plural(stats.extraReviews, 'Antwort', 'Antworten')} in der Extra-Übung (
            {plural(stats.extraReviews, 'zählt', 'zählen')} nicht zur Quote).
          </p>
        )}
      </Panel>

      <div className="mt-auto space-y-3 pt-6">
        <LinkButton href="/quiz">
          <Play className="mr-2 size-5" /> {openQuiz ? 'Quiz fortsetzen' : 'Quiz starten'}
        </LinkButton>
        <LinkButton href="/extra" variant="secondary">
          <Dumbbell className="mr-2 size-5" /> Extra-Übung
        </LinkButton>
        <LinkButton href="/artikel" variant="secondary">
          <BookOpen className="mr-2 size-5" /> Nachschlagen
        </LinkButton>
      </div>
    </>
  )
}
