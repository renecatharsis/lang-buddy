import config from '@payload-config'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { ArrowLeft } from 'lucide-react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { LinkButton, TopBar } from '@/components/ui'
import { ARTICLE_CATEGORIES } from '@/collections/Articles'

export const dynamic = 'force-dynamic'

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d+$/.test(id)) notFound()
  const payload = await getPayload({ config })
  const article = await payload.findByID({ collection: 'articles', id: Number(id), depth: 1, disableErrors: true })
  if (!article) notFound()
  const category = ARTICLE_CATEGORIES.find((c) => c.value === article.category)?.label
  const words = (article.relatedWords ?? []).filter((word) => typeof word === 'object')

  return (
    <>
      <TopBar>
        <LinkButton href="/artikel" variant="ghost">
          <ArrowLeft className="size-4" /> Nachschlagen
        </LinkButton>
      </TopBar>
      <article className="prose prose-slate max-w-none dark:prose-invert">
        <p className="text-sm font-semibold tracking-wide text-slate-500 uppercase">{category}</p>
        <h1>{article.title}</h1>
        <RichText data={article.content} />
      </article>
      {words.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">Wörter dazu</h2>
          <ul className="flex flex-wrap gap-2">
            {words.map((word) => (
              <li key={word.id} className="rounded-full bg-white px-3 py-1 text-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                <span lang="ru">{word.russian}</span> <span className="text-slate-500">· {word.german}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
