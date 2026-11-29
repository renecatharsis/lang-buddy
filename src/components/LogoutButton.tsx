'use client'

import { useRouter } from 'next/navigation'
import { variants } from './ui'

export function LogoutButton() {
  const router = useRouter()
  const logout = async () => {
    await fetch('/api/practice/session', { method: 'DELETE' }).catch(() => {})
    router.refresh()
  }
  return (
    <button type="button" className={variants.ghost} onClick={() => void logout()}>
      Abmelden
    </button>
  )
}
