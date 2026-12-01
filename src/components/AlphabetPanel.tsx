import { ChevronDown } from 'lucide-react'
import type { Alphabet } from '@/payload-types'

/** The Alphabet as a fold-out grid: each Letter in the accent colour, its German equivalent below. */
export function AlphabetPanel({ letters }: { letters: NonNullable<Alphabet['letters']> }) {
  if (letters.length === 0) return null
  return (
    <details className="group mb-5 overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
        Alphabet
        <ChevronDown className="size-5 text-slate-500 transition group-open:rotate-180" />
      </summary>
      <ul className="grid grid-cols-4 gap-px border-t border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800">
        {letters.map((entry) => (
          <li key={entry.id ?? entry.letter} className="flex flex-col items-center gap-1 bg-white px-1 py-3 text-center dark:bg-slate-900">
            <span lang="ru" className="text-xl font-medium text-accent">
              {entry.letter}
            </span>
            <span className="text-sm leading-tight break-words hyphens-auto">{entry.german}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}
