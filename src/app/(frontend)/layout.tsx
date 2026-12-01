import type { Metadata, Viewport } from 'next'
import React from 'react'
import { QueueSync } from '@/components/QueueSync'
import './styles.css'

export const metadata: Metadata = {
  title: 'Lang Buddy',
  description: 'Russisch lernen: Vokabeln, Aussprache und Grammatik.',
  applicationName: 'Lang Buddy',
  appleWebApp: { capable: true, title: 'Lang Buddy', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e4e0d0' },
    { media: '(prefers-color-scheme: dark)', color: '#1a1e19' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <QueueSync />
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
          {children}
        </main>
      </body>
    </html>
  )
}
