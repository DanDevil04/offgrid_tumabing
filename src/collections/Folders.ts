import type { CollectionConfig } from 'payload'

export const Folders: CollectionConfig = {
  access: {
    read: () => true,
    create: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
    update: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
    delete: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
  },
  slug: 'folders',
  admin: {
    useAsTitle: 'name',
  },
  folders: true,
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
  ],
}
