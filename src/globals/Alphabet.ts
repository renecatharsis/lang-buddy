import type { GlobalConfig } from 'payload'

/** The Alphabet: every Cyrillic Letter in order, each with its German equivalent. */
export const Alphabet: GlobalConfig = {
  slug: 'alphabet',
  label: 'Alphabet',
  admin: { group: 'Inhalte' },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'letters',
      label: 'Buchstaben',
      labels: { singular: 'Buchstabe', plural: 'Buchstaben' },
      type: 'array',
      admin: {
        initCollapsed: true,
        components: { RowLabel: '@/globals/LetterRowLabel#LetterRowLabel' },
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'letter',
              label: 'Buchstabe',
              type: 'text',
              required: true,
              admin: { placeholder: 'А а' },
            },
            {
              name: 'german',
              label: 'Deutsch',
              type: 'text',
              required: true,
              admin: {
                placeholder: 'Sch (stimmhaft)',
                description: 'Laut, bei Bedarf mit Hinweis in Klammern (z. B. „E (offen)“), oder ein Name wie „Härtezeichen“.',
              },
            },
          ],
        },
      ],
    },
  ],
}
