import config from '@payload-config'
import { cookies } from 'next/headers'
import { getPayload } from 'payload'
import { LEARNER_COOKIE, learnerIdFromCookieValue } from '@/practice/learnerCookie'
import { findLearner } from '@/practice/service'

/** The Learner remembered on this device, or null. */
export const currentLearner = async () => {
  const payload = await getPayload({ config })
  const id = learnerIdFromCookieValue((await cookies()).get(LEARNER_COOKIE)?.value)
  return { payload, learner: await findLearner(payload, id) }
}
