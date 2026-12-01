import config from '@payload-config'
import { ArrowLeft } from 'lucide-react'
import { getPayload } from 'payload'
import { AlphabetPanel } from '@/components/AlphabetPanel'
import { ArticleList } from '@/components/ArticleList'
import { LinkButton, TopBar } from '@/components/ui'
import { ARTICLE_CATEGORIES } from '@/collections/Articles'
import { lexicalText } from '@/lib/lexicalText'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Nachschlagen – Lang Buddy' }

export default async function ArticlesPage() {
  const payload = await getPayload({ config })
  const [{ docs }, alphabet] = await Promise.all([
    payload.find({ collection: 'articles', pagination: false, depth: 0, sort: 'title' }),
    payload.findGlobal({ slug: 'alphabet', depth: 0 }),
  ])
  const labels = new Map<string, string>(ARTICLE_CATEGORIES.map((c) => [c.value, c.label]))

  return (
    <>
      <TopBar>
        <LinkButton href="/" variant="ghost">
          <ArrowLeft className="size-4" /> Start
        </LinkButton>
      </TopBar>
      <h1 className="mb-4 text-3xl font-semibold">Nachschlagen</h1>
      <AlphabetPanel letters={alphabet.letters ?? []} />
      {docs.length === 0 ? (
        <p className="text-slate-500">Noch keine Artikel vorhanden.</p>
      ) : (
        <ArticleList
          categories={ARTICLE_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
          articles={docs.map((doc) => ({
            id: doc.id,
            title: doc.title,
            category: doc.category,
            categoryLabel: labels.get(doc.category) ?? doc.category,
            text: lexicalText(doc.content),
          }))}
        />
      )}
    </>
  )
}
