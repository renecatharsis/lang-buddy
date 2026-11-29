import type { CollectionConfig } from 'payload'

/**
 * Derived per-Learner schedule of one Card, rebuilt from its Quiz Reviews (docs/adr/0001).
 * A Card without a CardState is a New Card for that Learner.
 */
export const CardStates: CollectionConfig = {
  slug: 'card-states',
  labels: { singular: 'Kartenstand', plural: 'Kartenstände' },
  admin: {
    defaultColumns: ['learner', 'word', 'direction', 'dueAt', 'introducedDay'],
    group: 'Lernfortschritt',
  },
  indexes: [{ fields: ['learner', 'word', 'direction'], unique: true }],
  fields: [
    { name: 'learner', type: 'relationship', relationTo: 'learners', required: true, index: true },
    { name: 'word', type: 'relationship', relationTo: 'words', required: true, index: true },
    {
      name: 'direction',
      type: 'select',
      required: true,
      options: [
        { label: 'Erkennen (RU → DE)', value: 'recognition' },
        { label: 'Abrufen (DE → RU)', value: 'recall' },
      ],
    },
    { name: 'dueAt', type: 'date', index: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'introducedDay', type: 'text', index: true, admin: { description: 'Tag der ersten Quiz-Review (Europe/Berlin)' } },
    { name: 'knownOnce', type: 'checkbox', defaultValue: false, admin: { description: 'Mindestens einmal „Gewusst“' } },
    { name: 'fsrs', type: 'json' },
  ],
}
