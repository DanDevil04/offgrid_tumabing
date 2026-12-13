import type { Access, AccessResult, CollectionConfig } from 'payload'
import { sql } from '@payloadcms/db-postgres/drizzle'

const ownOrders: Access = ({ req }): AccessResult => {
  if (req.user?.collection === 'admins') {
    if (req.user.role === 'staff') return { and: [{ channel: { equals: 'physical-store' } }, { isDemo: { not_equals: true } }] }
    return true
  }
  if (req.user?.collection !== 'users') return false
  return { customer: { equals: req.user.id } }
}

const adminsOnly = ({ req }: { req: { user?: { collection?: string } | null } }) =>
  req.user?.collection === 'admins'
const managementOnly: Access = ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff'
const adminsOrTrustedProof = ({
  req,
}: {
  req: {
    user?: { collection?: string } | null
    context: Record<string, unknown>
  }
}) => (req.user?.collection === 'admins' && (req.user as { role?: string }).role !== 'staff') || req.context.trustedPaymentProofUpload === true

const manualPaymentMethods = ['gcash', 'maya']

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    group: 'Commerce',
    useAsTitle: 'orderNumber',
    defaultColumns: ['orderNumber', 'isDemo', 'customerName', 'channel', 'status', 'total', 'createdAt'],
  },
  access: {
    create: ({ req }) => req.context.trustedOrderCreation === true,
    read: ownOrders,
    update: adminsOrTrustedProof,
    delete: managementOnly,
  },
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        if (operation !== 'create' || !data) return data
        if (data.paymentMethod === 'card') {
          throw new Error('Card payments are disabled because no payment gateway is configured.')
        }
        const isStoreCash = data.channel === 'physical-store' && data.paymentMethod === 'cash'
        const isCOD = data.paymentMethod === 'cod'
        data.paymentStatus = isStoreCash ? 'paid' : 'pending'
        data.codStatus = isCOD ? 'pending-dispatch' : 'not-applicable'
        if (isStoreCash) data.receiptIssuedAt = new Date().toISOString()
        return data
      },
    ],
    beforeChange: [
      async ({ data, operation, req, context, originalDoc }) => {
        if (operation === 'update') {
          const paymentMethod = data.paymentMethod ?? originalDoc.paymentMethod
          const nextPaymentStatus = data.paymentStatus ?? originalDoc.paymentStatus
          const nextCODStatus = data.codStatus ?? originalDoc.codStatus

          if (paymentMethod === 'card') {
            throw new Error('Card payments are disabled because no payment gateway is configured.')
          }

          if (context.trustedPaymentProofUpload === true) {
            if (!manualPaymentMethods.includes(paymentMethod)) {
              throw new Error('Payment proof is not accepted for this payment method.')
            }
            if (['paid', 'refunded'].includes(originalDoc.paymentStatus)) {
              throw new Error('This payment can no longer be changed by the customer.')
            }
            data.paymentStatus = 'for-verification'
            return data
          }

          if (manualPaymentMethods.includes(paymentMethod)) {
            const proof = data.paymentProofUpload ?? originalDoc.paymentProofUpload
            const reference = data.paymentReference ?? originalDoc.paymentReference
            if (nextPaymentStatus === 'verified' && (!proof || !reference)) {
              throw new Error('A payment reference and private proof are required for verification.')
            }
            if (nextPaymentStatus === 'paid') {
              const verifyingAdmin =
                req.user?.collection === 'admins' ? req.user : null
              const authorizedVerification =
                context.trustedPaymentVerification === true &&
                verifyingAdmin &&
                proof &&
                reference
              if (!authorizedVerification) {
                throw new Error(
                  'Manual payments can only be marked paid through the admin verification action.',
                )
              }
              data.paymentVerifiedAt = new Date().toISOString()
              data.paymentVerifiedBy = verifyingAdmin.id
              data.receiptIssuedAt = new Date().toISOString()
            }
          }

          if (nextPaymentStatus === 'refunded' && originalDoc.paymentStatus !== 'paid') {
            throw new Error('Only a previously paid order can be marked refunded.')
          }

          if (paymentMethod === 'cod') {
            if (nextCODStatus === 'collected') {
              data.paymentStatus = 'paid'
              data.codCollectedAt = data.codCollectedAt ?? new Date().toISOString()
              data.receiptIssuedAt = data.receiptIssuedAt ?? new Date().toISOString()
            } else if (nextPaymentStatus === 'paid') {
              throw new Error('COD can only be marked paid after collection is confirmed.')
            }
          }

          return data
        }

        if (operation !== 'create' || context.trustedOrderCreation !== true) return data

        const stockField = data.channel === 'physical-store' ? 'storeStock' : 'onlineStock'
        const requestedByProduct = new Map<
          string,
          Array<{ size: string; color: string; quantity: number }>
        >()
        for (const item of data.items ?? []) {
          const productId =
            typeof item.product === 'object' && item.product
              ? String(item.product.id)
              : String(item.product)
          const requested = requestedByProduct.get(productId) ?? []
          requested.push({ size: item.size, color: item.color, quantity: item.quantity })
          requestedByProduct.set(productId, requested)
        }

        const sortedProductIds = [...requestedByProduct.keys()].sort()
        const dbAdapter = req.payload.db as {
          name?: string
          sessions?: Record<string, { db?: { execute: (query: unknown) => Promise<unknown> } }>
        }
        const isPostgres = dbAdapter.name === 'postgres'
        const txId = req.transactionID ? await req.transactionID : undefined
        const txDb = isPostgres && txId ? dbAdapter.sessions?.[String(txId)]?.db : undefined

        if (isPostgres && (!txDb || typeof txDb.execute !== 'function')) {
          throw new Error(
            'Active PostgreSQL transaction is required for inventory locking. Order aborted to protect stock integrity.',
          )
        }

        for (const productId of sortedProductIds) {
          if (txDb) {
            await txDb.execute(
              sql`SELECT pg_advisory_xact_lock(hashtext(${`offgrid:product:${productId}`}))`,
            )
          }
          const requested = requestedByProduct.get(productId)!
          const product = await req.payload.findByID({
            collection: 'products',
            id: productId,
            depth: 0,
            overrideAccess: true,
            req,
          })
          const existingVariants = product.variants ?? []
          for (const item of requested) {
            const exists = existingVariants.some(
              (variant) => variant.size === item.size && variant.color === item.color,
            )
            if (!exists) {
              throw new Error(
                `Selected variant (${item.size} / ${item.color}) does not exist for ${product.name}.`,
              )
            }
          }
          const variants = existingVariants.map((variant) => {
            const quantity = requested
              .filter((item) => item.size === variant.size && item.color === variant.color)
              .reduce((sum, item) => sum + item.quantity, 0)
            if (!quantity) return variant
            if (variant[stockField] < quantity) {
              throw new Error(
                `Insufficient ${stockField === 'storeStock' ? 'store' : 'online'} stock for ${product.name} (${variant.size} / ${variant.color}).`,
              )
            }
            return { ...variant, [stockField]: variant[stockField] - quantity }
          })
          await req.payload.update({
            collection: 'products',
            id: productId,
            data: { variants },
            context: { inventoryOrder: true },
            overrideAccess: true,
            req,
          })
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'orderNumber', type: 'text', required: true, unique: true, index: true },
    {
      name: 'isDemo',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Demo transaction',
      access: { create: adminsOnly, update: adminsOnly },
      admin: {
        description: 'Demo records are reported separately from real sales.',
        position: 'sidebar',
      },
    },
    {
      name: 'demoBatch',
      type: 'text',
      index: true,
      access: { create: adminsOnly, update: adminsOnly },
      admin: {
        condition: (_, siblingData) => siblingData.isDemo === true,
        position: 'sidebar',
      },
    },
    {
      name: 'demoTransactionDate',
      type: 'date',
      access: { create: adminsOnly, update: adminsOnly },
      admin: {
        condition: (_, siblingData) => siblingData.isDemo === true,
        description: 'Reporting date for demo analytics; the audit creation timestamp is unchanged.',
        position: 'sidebar',
      },
    },
    { name: 'customer', type: 'relationship', relationTo: 'users' },
    { name: 'customerName', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    {
      name: 'paymentAccessTokenHash',
      type: 'text',
      hidden: true,
      access: {
        create: ({ req }) => req.context.trustedOrderCreation === true,
        read: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
        update: () => false,
      },
    },
    { name: 'phone', type: 'text', required: true },
    {
      name: 'deliveryAddress',
      type: 'group',
      fields: [
        { name: 'line1', type: 'text', required: true },
        { name: 'barangay', type: 'text', required: true },
        { name: 'city', type: 'text', required: true },
        { name: 'province', type: 'text', required: true },
        { name: 'postalCode', type: 'text', required: true },
      ],
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'product', type: 'relationship', relationTo: 'products', required: true },
        { name: 'name', type: 'text', required: true },
        { name: 'sku', type: 'text', index: true },
        { name: 'size', type: 'text', required: true },
        { name: 'color', type: 'text', required: true },
        { name: 'quantity', type: 'number', required: true, min: 1 },
        { name: 'unitPrice', type: 'number', required: true, min: 0 },
      ],
    },
    { name: 'subtotal', type: 'number', required: true, min: 0 },
    { name: 'shipping', type: 'number', required: true, min: 0 },
    { name: 'total', type: 'number', required: true, min: 0 },
    {
      name: 'paymentMethod',
      type: 'select',
      required: true,
      options: ['cod', 'gcash', 'maya', 'card', 'cash'],
    },
    {
      name: 'paymentStatus',
      type: 'select',
      defaultValue: 'pending',
      options: [
        'pending',
        'for-verification',
        'verified',
        'paid',
        'failed',
        'rejected',
        'refunded',
      ],
      access: { create: adminsOnly, update: adminsOnly },
      admin: { position: 'sidebar' },
    },
    {
      name: 'paymentReference',
      type: 'text',
      label: 'Payment reference number',
      admin: {
        condition: (_, siblingData) =>
          ['gcash', 'maya'].includes(siblingData.paymentMethod),
      },
    },
    {
      name: 'paymentProof',
      type: 'upload',
      relationTo: 'media',
      label: 'Legacy payment proof',
      admin: {
        condition: (_, siblingData) =>
          ['gcash', 'maya'].includes(siblingData.paymentMethod),
      },
    },
    {
      name: 'paymentProofUpload',
      type: 'upload',
      relationTo: 'payment-proofs',
      label: 'Private payment proof',
      access: {
        create: adminsOrTrustedProof,
        update: adminsOrTrustedProof,
      },
      admin: {
        condition: (_, siblingData) =>
          ['gcash', 'maya'].includes(siblingData.paymentMethod),
      },
    },
    {
      name: 'paymentVerifiedAt',
      type: 'date',
      access: { create: adminsOnly, update: adminsOnly },
      admin: { position: 'sidebar' },
    },
    {
      name: 'paymentVerifiedBy',
      type: 'relationship',
      relationTo: 'admins',
      access: { create: adminsOnly, update: adminsOnly },
      admin: { position: 'sidebar' },
    },
    {
      name: 'codStatus',
      type: 'select',
      defaultValue: 'not-applicable',
      options: [
        'not-applicable',
        'pending-dispatch',
        'out-for-delivery',
        'collected',
        'failed',
        'returned',
      ],
      access: { create: adminsOnly, update: adminsOnly },
      admin: {
        condition: (_, siblingData) => siblingData.paymentMethod === 'cod',
        position: 'sidebar',
      },
    },
    {
      name: 'codCollectedAt',
      type: 'date',
      access: { create: adminsOnly, update: adminsOnly },
      admin: {
        condition: (_, siblingData) => siblingData.paymentMethod === 'cod',
        position: 'sidebar',
      },
    },
    {
      name: 'receiptIssuedAt',
      type: 'date',
      access: { create: adminsOnly, update: adminsOnly },
      admin: { position: 'sidebar', readOnly: true },
    },
    { name: 'channel', type: 'select', required: true, options: ['online', 'physical-store'] },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      options: ['pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled'],
      access: { create: adminsOnly, update: adminsOnly },
      admin: { position: 'sidebar' },
    },
  ],
  versions: { maxPerDoc: 30 },
}
