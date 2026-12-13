import type { CollectionConfig } from 'payload'

import { createFolderField, createTagField } from 'payload'
import { safeRevalidateTags } from '../lib/cache'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
    create: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
    update: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
    delete: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    createFolderField({ relationTo: 'folders' }),
    createTagField({ relationTo: 'tags' }),
  ],
  hooks: {
    afterChange: [
      async ({ doc, req }) => {
        const affectedProducts = await req.payload.find({
          collection: 'products',
          depth: 0,
          limit: 100,
          overrideAccess: true,
          req,
          where: {
            or: [
              { image: { equals: doc.id } },
              { productOnlyImage: { equals: doc.id } },
              { modelImage: { equals: doc.id } },
              { 'gallery.image': { equals: doc.id } },
            ],
          },
        })
        const tags = ['products']
        for (const product of affectedProducts.docs) {
          if (product.slug) tags.push(`product:${product.slug}`)
        }
        await safeRevalidateTags(...tags)
        return doc
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        await safeRevalidateTags('products')
        return doc
      },
    ],
  },
  upload: {
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'public, max-age=3600, s-maxage=3600')
      return headers
    },
  },
}
