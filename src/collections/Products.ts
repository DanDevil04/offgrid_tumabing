import type { CollectionConfig } from 'payload'
import { safeRevalidateTags } from '../lib/cache'

const adminOrManager = ({
  req,
}: {
  req: { user?: { collection?: string; role?: string | null } | null }
}) =>
  req.user?.collection === 'admins' &&
  (!req.user.role || req.user.role === 'admin' || req.user.role === 'manager')

export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    group: 'Commerce',
    useAsTitle: 'name',
    defaultColumns: ['name', 'sku', 'category', 'price', 'availability'],
  },
  access: {
    read: () => true,
    create: adminOrManager,
    update: adminOrManager,
    delete: adminOrManager,
  },
  hooks: {
    afterChange: [
      async ({ doc, previousDoc }) => {
        const tags = ['products']
        if (previousDoc?.slug) tags.push(`product:${previousDoc.slug}`)
        if (doc.slug) tags.push(`product:${doc.slug}`)
        await safeRevalidateTags(...tags)
        return doc
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        const tags = ['products']
        if (doc.slug) tags.push(`product:${doc.slug}`)
        await safeRevalidateTags(...tags)
        return doc
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'slug', type: 'slug', useAsSlug: 'name' },
    { name: 'sku', type: 'text', required: true, unique: true, index: true },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      index: true,
      filterOptions: { active: { equals: true } },
      admin: { position: 'sidebar' },
    },
    { name: 'description', type: 'textarea', required: true },
    { name: 'price', type: 'number', required: true, min: 0 },
    { name: 'compareAtPrice', type: 'number', min: 0 },
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    {
      name: 'productOnlyImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Product-only gallery image',
      admin: {
        description:
          'A clean product-only view used as slide 1 on the product detail page. The primary image is used until this is set.',
      },
    },
    {
      name: 'modelImage',
      type: 'upload',
      relationTo: 'media',
      label: 'On-model gallery image',
      admin: {
        description:
          'The same product worn by a model, used as slide 2. The first legacy gallery image is used until this is set.',
      },
    },
    {
      name: 'gallery',
      type: 'array',
      admin: {
        description:
          'Legacy additional images. Product detail pages now prioritize the two dedicated gallery images above.',
      },
      fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }],
    },
    {
      name: 'availability',
      type: 'select',
      defaultValue: 'active',
      options: ['active', 'sold-out', 'archived'],
      admin: { position: 'sidebar' },
    },
    { name: 'featured', type: 'checkbox', defaultValue: false },
    { name: 'newArrival', type: 'checkbox', defaultValue: false },
    { name: 'popularity', type: 'number', defaultValue: 0, min: 0 },
    {
      name: 'variants',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        {
          name: 'size',
          type: 'select',
          required: true,
          options: ['S', 'M', 'L', 'XL', 'XXL', 'ONE SIZE'],
        },
        { name: 'color', type: 'text', required: true },
        { name: 'colorHex', type: 'text', required: true },
        { name: 'onlineStock', type: 'number', required: true, min: 0, defaultValue: 0 },
        { name: 'storeStock', type: 'number', required: true, min: 0, defaultValue: 0 },
      ],
    },
  ],
  versions: { maxPerDoc: 20 },
}
