import path from 'path'
import type { CollectionConfig } from 'payload'

/** Images, e.g. for Articles. */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Bild', plural: 'Bilder' },
  admin: { group: 'Inhalte' },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      label: 'Alternativtext',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    staticDir: path.resolve(process.cwd(), 'media/images'),
    mimeTypes: ['image/*'],
  },
}
