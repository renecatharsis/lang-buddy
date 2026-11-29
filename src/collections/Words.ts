import type { CollectionConfig, FieldHook } from 'payload'
import { applyStressShortcut, validateStress } from '@/practice/stress'

const stressShortcut: FieldHook = ({ value }) =>
  typeof value === 'string' ? applyStressShortcut(value.trim()) : value

const trim: FieldHook = ({ value }) => (typeof value === 'string' ? value.trim() : value)

/** A Word: one meaning, German ↔ Russian. Each Word yields two Cards (Recognition, Recall). */
export const Words: CollectionConfig = {
  slug: 'words',
  labels: { singular: 'Wort', plural: 'Wörter' },
  admin: {
    useAsTitle: 'german',
    defaultColumns: ['german', 'russian', 'transcription', 'audio', 'createdAt'],
    group: 'Inhalte',
    listSearchableFields: ['german', 'russian', 'transcription'],
  },
  access: {
    read: () => true,
  },
  defaultSort: '-createdAt',
  hooks: {
    beforeDelete: [
      // Deleting a Word deletes its Cards' progress and all their Reviews.
      async ({ id, req }) => {
        await req.payload.delete({ collection: 'reviews', where: { word: { equals: id } }, req })
        await req.payload.delete({ collection: 'card-states', where: { word: { equals: id } }, req })
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'german',
          label: 'Deutsch',
          type: 'text',
          required: true,
          hooks: { beforeValidate: [trim] },
          admin: { placeholder: 'der Hund' },
        },
        {
          name: 'russian',
          label: 'Russisch',
          type: 'text',
          required: true,
          hooks: { beforeValidate: [stressShortcut] },
          validate: (value: string | null | undefined) => {
            if (!value) return 'Pflichtfeld'
            return validateStress(value) ?? true
          },
          admin: {
            placeholder: "соба'ка",
            description: "Mit Betonung: соба́ка oder соба'ка (Apostroph nach dem betonten Vokal).",
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'transcription',
          label: 'Lautschrift',
          type: 'text',
          required: true,
          hooks: { beforeValidate: [trim] },
          admin: {
            placeholder: 'sa-BA-ka',
            description: 'Lateinische Umschrift, Silben mit Bindestrich, betonte Silbe in Großbuchstaben.',
          },
        },
        {
          name: 'hint',
          label: 'Hinweis',
          type: 'text',
          hooks: { beforeValidate: [trim] },
          admin: {
            placeholder: 'Sitzmöbel',
            description: 'Nur bei mehreren Bedeutungen, z. B. „Bank (Sitzmöbel)“.',
          },
        },
      ],
    },
    {
      name: 'audio',
      label: 'Audio (Russisch)',
      type: 'upload',
      relationTo: 'audio',
    },
    {
      type: 'collapsible',
      label: 'Beispielsatz',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'exampleRu',
          label: 'Beispielsatz Russisch',
          type: 'text',
          hooks: { beforeValidate: [stressShortcut] },
        },
        {
          name: 'exampleDe',
          label: 'Beispielsatz Deutsch',
          type: 'text',
          hooks: { beforeValidate: [trim] },
        },
      ],
    },
    {
      name: 'articles',
      label: 'Artikel',
      type: 'join',
      collection: 'articles',
      on: 'relatedWords',
      admin: { allowCreate: false },
    },
  ],
}
