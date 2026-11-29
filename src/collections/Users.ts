import type { CollectionConfig } from 'payload'

/** Editors: people who curate Words and Articles in the admin panel (see CONTEXT.md). */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Editor', plural: 'Editors' },
  admin: {
    useAsTitle: 'email',
    group: 'Verwaltung',
  },
  auth: true,
  fields: [],
}
