import type { Access, CollectionConfig } from 'payload'

const adminOrManager: Access = ({ req }) => {
  const user = req.user as { collection?: string; role?: string | null } | null
  return (
    user?.collection === 'admins' &&
    (!user.role || user.role === 'admin' || user.role === 'manager')
  )
}

import { safeRevalidateTags } from '../lib/cache'

async function invalidateCatalog() {
  await safeRevalidateTags('products')
}

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    group: 'Commerce',
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'sortOrder', 'active'],
  },
  access: {
    read: () => true,
    create: adminOrManager,
    update: adminOrManager,
    delete: adminOrManager,
  },
  hooks: {
    afterChange: [
      async ({ doc }) => {
        await invalidateCatalog()
        return doc
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        await invalidateCatalog()
        return doc
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'slug', type: 'slug', useAsSlug: 'name' },
    { name: 'description', type: 'textarea' },
    { name: 'sortOrder', type: 'number', defaultValue: 0, min: 0 },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
  versions: { maxPerDoc: 20 },
}
