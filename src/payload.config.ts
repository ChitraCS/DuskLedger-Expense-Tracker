import path from 'path'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import { Users } from './collections/Users'
import { Expenses } from './collections/Expenses'
import { MonthlyBudgets } from './collections/MonthlyBudgets'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

function requiredEnv(name: string) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`${name} must be configured in the deployment environment.`)
  }
  return value
}

const blobToken = process.env.BLOB_READ_WRITE_TOKEN
if (process.env.VERCEL === '1' && !blobToken) {
  throw new Error('BLOB_READ_WRITE_TOKEN must be configured on Vercel.')
}

export default buildConfig({
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    dashboard: {
      widgets: [],
      defaultLayout: [
        { widgetSlug: 'activity', width: 'full' },
        { widgetSlug: 'collections', width: 'full' },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en: adminLanguage },
  },
  secret: requiredEnv('PAYLOAD_SECRET'),
  db: postgresAdapter({
    idType: 'uuid',
    pool: {
      connectionString: requiredEnv('DATABASE_URL'),
    },
  }),
  collections: [Admins, Users, Expenses, MonthlyBudgets, Media, Folders, Tags],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
  plugins: [mcpPlugin({})],
  storage: [
    vercelBlobStorage({
      enabled: Boolean(blobToken),
      collections: { media: true },
      token: blobToken,
    }),
  ],
})
