import type { CollectionConfig } from 'payload'

export const normalizeEmail = (email: string) => email.trim().toLowerCase()

/** A Learner practises in the frontend, identified only by email (not a credential). */
export const Learners: CollectionConfig = {
  slug: 'learners',
  labels: { singular: 'Lernende:r', plural: 'Lernende' },
  admin: { useAsTitle: 'email', group: 'Lernfortschritt' },
  fields: [
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
      hooks: {
        beforeValidate: [({ value }) => (typeof value === 'string' ? normalizeEmail(value) : value)],
      },
    },
  ],
}
