import type { CollectionConfig } from 'payload'

export const ARTICLE_CATEGORIES = [
  { label: 'Grammatik', value: 'grammatik' },
  { label: 'Aussprache', value: 'aussprache' },
  { label: 'Wissenswertes', value: 'wissenswertes' },
] as const

/** Reference content about the Russian language, filed under one Category. */
export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Artikel', plural: 'Artikel' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'updatedAt'],
    group: 'Inhalte',
  },
  access: {
    read: () => true,
  },
  defaultSort: 'title',
  fields: [
    { name: 'title', label: 'Titel', type: 'text', required: true },
    {
      name: 'category',
      label: 'Kategorie',
      type: 'select',
      required: true,
      options: [...ARTICLE_CATEGORIES],
      index: true,
    },
    { name: 'content', label: 'Inhalt', type: 'richText', required: true },
    {
      name: 'relatedWords',
      label: 'Zugehörige Wörter',
      type: 'relationship',
      relationTo: 'words',
      hasMany: true,
      admin: { description: 'Auf der Antwortseite dieser Wörter erscheint ein Link zu diesem Artikel.' },
    },
  ],
}
