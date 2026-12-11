import path from 'path'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import { Users } from './collections/Users'
import { Products } from './collections/Products'
import { Orders } from './collections/Orders'
import { InventoryAdjustments } from './collections/InventoryAdjustments'
import { Categories } from './collections/Categories'
import { ContactSubmissions } from './collections/ContactSubmissions'
import { PaymentProofs } from './collections/PaymentProofs'
import { SystemSettings } from './globals/SystemSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const hasS3Config = Boolean(
  process.env.S3_BUCKET &&
    process.env.S3_ENDPOINT &&
    process.env.S3_ACCESS_KEY_ID &&
    process.env.S3_SECRET_ACCESS_KEY,
)

// Use a distinct private bucket for payment proofs. Never route them into
// the storefront media bucket or disable Payload's read access checks.
const hasProofStorage = Boolean(
  hasS3Config &&
    process.env.S3_PAYMENT_PROOFS_BUCKET &&
    process.env.S3_PAYMENT_PROOFS_BUCKET !== process.env.S3_BUCKET,
)

const storageConfig = {
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.S3_REGION || 'ap-northeast-2',
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
  },
}

// Supavisor session connections are pinned to a backend. On Vercel, use
// transaction pooling instead; preserve local and non-Supabase configurations.
const isVercel = process.env.VERCEL === '1'
function getDatabaseUrl(): string | undefined {
  const value = process.env.DATABASE_URL
  if (!isVercel || !value?.startsWith('postgres')) return value
  const url = new URL(value)
  if (url.hostname.endsWith('.pooler.supabase.com') && (!url.port || url.port === '5432')) {
    url.port = '6543'
  }
  return url.toString()
}

export default buildConfig({
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    components: {
      beforeLogin: ['/components/payload-admin/offgrid-admin-login#OffgridAdminLogin'],
      graphics: {
        Logo: '/components/payload-admin/offgrid-admin-login#OffgridAdminLogo',
      },
    },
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
    meta: {
      titleSuffix: ' — OFFGRID Admin',
    },
  },
  db: process.env.DATABASE_URL?.startsWith('postgres')
    ? postgresAdapter({
        pool: {
          connectionString: getDatabaseUrl(),
          max: isVercel ? 2 : 3,
          idleTimeoutMillis: isVercel ? 5000 : 10000,
          connectionTimeoutMillis: 15000,
        },
        schemaName: 'offgrid',
        push: !isVercel && process.env.PAYLOAD_DB_PUSH === 'true',
      })
    : sqliteAdapter({
        client: {
          url: process.env.DATABASE_URL || 'file:./offgrid.db',
        },
      }),
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || 'offgrid-local-dev-secret-change-in-production',
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en: adminLanguage },
  },
  collections: [
    Admins,
    Media,
    Folders,
    Tags,
    Users,
    Categories,
    Products,
    Orders,
    PaymentProofs,
    InventoryAdjustments,
    ContactSubmissions,
  ],
  globals: [SystemSettings],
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
    ...(hasS3Config
      ? [
          s3Storage({
            collections: {
              media: { prefix: 'media' },
            },
            bucket: process.env.S3_BUCKET!,
            config: storageConfig,
          }),
        ]
      : []),
    ...(hasProofStorage
      ? [
          s3Storage({
            collections: {
              'payment-proofs': { prefix: 'payment-proofs' },
            },
            bucket: process.env.S3_PAYMENT_PROOFS_BUCKET!,
            config: storageConfig,
          }),
        ]
      : []),
  ],
})
