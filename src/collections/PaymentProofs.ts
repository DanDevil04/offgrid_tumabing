import type { CollectionConfig } from 'payload'

const adminsOnly = ({ req }: { req: { user?: { collection?: string; role?: string | null } | null } }) =>
  (req.user?.collection === 'admins' && req.user.role !== 'staff')

export const PaymentProofs: CollectionConfig = {
  slug: 'payment-proofs',
  admin: {
    group: 'Commerce',
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'order', 'createdAt'],
  },
  access: {
    create: ({ req }) =>
      (req.user?.collection === 'admins' && req.user.role !== 'staff') || req.context.trustedPaymentProofUpload === true,
    read: adminsOnly,
    update: () => false,
    delete: adminsOnly,
  },
  hooks: {
    beforeOperation: [
      ({ args, operation }) => {
        // Vercel's filesystem is not persistent. Do not accept a payment
        // proof unless its dedicated storage is configured.
        if (process.env.VERCEL === '1' && operation === 'create') {
          if (
            !process.env.S3_BUCKET ||
            !process.env.S3_ENDPOINT ||
            !process.env.S3_ACCESS_KEY_ID ||
            !process.env.S3_SECRET_ACCESS_KEY ||
            !process.env.S3_PAYMENT_PROOFS_BUCKET ||
            process.env.S3_PAYMENT_PROOFS_BUCKET === process.env.S3_BUCKET
          ) {
            throw new Error('Payment proof storage is temporarily unavailable. Please contact the store.')
          }
        }
        return args
      },
    ],
  },
  fields: [
    {
      name: 'order',
      type: 'relationship',
      relationTo: 'orders',
      required: true,
      index: true,
    },
  ],
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, no-store')
      return headers
    },
  },
}
