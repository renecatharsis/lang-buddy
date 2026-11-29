import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

const base =
  'inline-flex min-h-12 w-full items-center justify-center rounded-2xl px-5 py-3 text-base font-semibold transition active:scale-[0.98] disabled:opacity-50'

export const variants = {
  primary: `${base} bg-accent text-white hover:bg-accent-strong`,
  secondary: `${base} bg-white text-slate-900 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-800 dark:hover:bg-slate-800`,
  good: `${base} bg-good text-white`,
  bad: `${base} bg-bad text-white`,
  ghost:
    'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
}

export function Button({ variant = 'primary', className = '', ...props }: ComponentProps<'button'> & { variant?: keyof typeof variants }) {
  return <button type="button" className={`${variants[variant]} ${className}`} {...props} />
}

export function LinkButton({ variant = 'primary', className = '', ...props }: ComponentProps<typeof Link> & { variant?: keyof typeof variants }) {
  return <Link className={`${variants[variant]} ${className}`} {...props} />
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 ${className}`}>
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
