import type { CollectionConfig } from 'payload'

/**
 * A Quiz: at most 20 Cards whose Reviews update the schedule. `cards` holds CardKeys ("<wordId>:<direction>")
 * in asking order. An open Quiz from an earlier Europe/Berlin day counts as discarded.
 */
export const Quizzes: CollectionConfig = {
  slug: 'quizzes',
  labels: { singular: 'Quiz', plural: 'Quizze' },
  admin: { useAsTitle: 'day', defaultColumns: ['learner', 'day', 'status', 'createdAt'], group: 'Lernfortschritt' },
  fields: [
    { name: 'learner', type: 'relationship', relationTo: 'learners', required: true, index: true },
    { name: 'day', type: 'text', required: true, index: true, admin: { description: 'Tag in Europe/Berlin (YYYY-MM-DD)' } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'open',
      index: true,
      options: [
        { label: 'Offen', value: 'open' },
        { label: 'Abgeschlossen', value: 'completed' },
        { label: 'Beendet', value: 'ended' },
      ],
    },
    { name: 'cards', type: 'json', required: true },
    { name: 'completedAt', type: 'date' },
  ],
}
