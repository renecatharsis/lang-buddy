/** The Learner is remembered per device in a long-lived httpOnly cookie holding their id. */
export const LEARNER_COOKIE = 'lb_learner'
const ONE_YEAR = 60 * 60 * 24 * 365

export const learnerIdFromCookieValue = (value: string | undefined | null): number | null => {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

export const learnerIdFromCookieHeader = (header: string | null): number | null => {
  const match = header?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${LEARNER_COOKIE}=`))
  return learnerIdFromCookieValue(match?.slice(LEARNER_COOKIE.length + 1))
}

const isHttps = (headers: Headers, url: string | undefined) =>
  headers.get('x-forwarded-proto') === 'https' || (url?.startsWith('https:') ?? false)

export const learnerCookie = (learnerId: number, headers: Headers, url?: string) =>
  [
    `${LEARNER_COOKIE}=${learnerId}`,
    'Path=/',
    `Max-Age=${ONE_YEAR}`,
    'HttpOnly',
    'SameSite=Lax',
    ...(isHttps(headers, url) ? ['Secure'] : []),
  ].join('; ')

export const clearLearnerCookie = () => `${LEARNER_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`
