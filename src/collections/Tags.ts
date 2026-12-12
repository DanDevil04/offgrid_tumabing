import type { CollectionConfig } from 'payload'

export const Tags: CollectionConfig = {
  access: {
    read: () => true,
    create: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
    update: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
    delete: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
  },
  slug: 'tags',
  admin: {
    useAsTitle: 'name',
  },
  tags: true,
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
  ],
}
