import { redirect } from 'next/navigation'
import { QuizRunner } from '@/components/QuizRunner'
import { currentLearner } from '@/lib/currentLearner'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Quiz – Lang Buddy' }

export default async function QuizPage() {
  const { learner } = await currentLearner()
  if (!learner) redirect('/')
  return <QuizRunner />
}
