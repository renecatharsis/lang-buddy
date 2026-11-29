'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { stripStress } from '@/practice/stress'

export interface ArticleListItem {
  id: number
  title: string
  category: string
  categoryLabel: string
  text: string
}

const normalize = (value: string) => stripStress(value).toLocaleLowerCase('de').replace(/ё/g, 'е')

/** Articles grouped by Category, searchable by title and content (stress marks and ё are ignored). */
export function ArticleList({ articles, categories }: { articles: ArticleListItem[]; categories: { value: string; label: string }[] }) {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return articles
    return articles.filter((article) => normalize(`${article.title} ${article.text}`).includes(q))
  }, [articles, query])

  return (
    <div className="space-y-5">
      <input
        type="search"
        placeholder="Suchen …"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 dark:border-slate-700 dark:bg-slate-900"
      />
      {filtered.length === 0 && <p className="text-center text-slate-500">Nichts gefunden.</p>}
      {categories.map((category) => {
        const items = filtered.filter((article) => article.category === category.value)
        if (items.length === 0) return null
        return (
          <section key={category.value}>
            <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">{category.label}</h2>
            <ul className="divide-y divide-slate-200 overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
              {items.map((article) => (
                <li key={article.id}>
                  <Link href={`/artikel/${article.id}`} className="block px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800">
                    {article.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
