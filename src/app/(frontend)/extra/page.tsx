import { redirect } from 'next/navigation'
import { ExtraPractice } from '@/components/ExtraPractice'
import { currentLearner } from '@/lib/currentLearner'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Extra-Übung – Lang Buddy' }

export default async function ExtraPage() {
  const { learner } = await currentLearner()
  if (!learner) redirect('/')
  return <ExtraPractice />
}
