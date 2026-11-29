import path from 'path'
import type { CollectionConfig } from 'payload'

/** Russian pronunciation recordings for Words. */
export const Audio: CollectionConfig = {
  slug: 'audio',
  labels: { singular: 'Audio', plural: 'Audio' },
  admin: { group: 'Inhalte' },
  access: {
    read: () => true,
  },
  fields: [],
  upload: {
    staticDir: path.resolve(process.cwd(), 'media/audio'),
    mimeTypes: ['audio/*'],
  },
}
