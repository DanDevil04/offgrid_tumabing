import type { CollectionConfig } from 'payload'

const adminsOnly = ({ req }: { req: { user?: { collection?: string } | null } }) =>
  req.user?.collection === 'admins'

export const PaymentProofs: CollectionConfig = {
  slug: 'payment-proofs',
  admin: {
    group: 'Commerce',
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'order', 'createdAt'],
  },
  access: {
    create: ({ req }) =>
      req.user?.collection === 'admins' || req.context.trustedPaymentProofUpload === true,
    read: adminsOnly,
    update: () => false,
    delete: adminsOnly,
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
