import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Articles } from './collections/Articles'
import { Audio } from './collections/Audio'
import { CardStates } from './collections/CardStates'
import { Learners } from './collections/Learners'
import { Media } from './collections/Media'
import { Quizzes } from './collections/Quizzes'
import { Reviews } from './collections/Reviews'
import { Users } from './collections/Users'
import { Words } from './collections/Words'
import { Alphabet } from './globals/Alphabet'
import { practiceEndpoints } from './endpoints/practice'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' – Lang Buddy',
    },
  },
  collections: [Words, Articles, Audio, Media, Learners, Quizzes, Reviews, CardStates, Users],
  globals: [Alphabet],
  endpoints: practiceEndpoints,
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [],
})
