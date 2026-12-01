import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

const base =
  'inline-flex min-h-12 w-full items-center justify-center rounded-2xl px-5 py-3 text-base font-semibold transition active:scale-[0.98] disabled:opacity-50'

export const variants = {
  primary: `${base} bg-accent text-on-accent hover:bg-accent-strong`,
  secondary: `${base} bg-surface text-ink ring-1 ring-line hover:bg-inset`,
  good: `${base} bg-good text-on-good`,
  bad: `${base} bg-bad text-on-bad`,
  ghost:
    'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-muted hover:text-ink',
}

export function Button({ variant = 'primary', className = '', ...props }: ComponentProps<'button'> & { variant?: keyof typeof variants }) {
  return <button type="button" className={`${variants[variant]} ${className}`} {...props} />
}

export function LinkButton({ variant = 'primary', className = '', ...props }: ComponentProps<typeof Link> & { variant?: keyof typeof variants }) {
  return <Link className={`${variants[variant]} ${className}`} {...props} />
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line ${className}`}>
      {children}
    </section>
  )
}

export function TopBar({ children, right }: { children?: ReactNode; right?: ReactNode }) {
  return (
    <header className="mb-4 flex min-h-10 items-center justify-between gap-2">
      <div className="flex items-center gap-2">{children}</div>
      <div className="flex items-center gap-2">{right}</div>
    </header>
  )
}
