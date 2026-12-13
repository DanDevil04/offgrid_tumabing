import type { Access, CollectionConfig } from 'payload'

const isSelfOrAdmin: Access = ({ req }) => {
  if ((req.user?.collection === 'admins' && req.user.role !== 'staff')) return true
  if (req.user?.collection !== 'users') return false
  return { id: { equals: req.user.id } }
}

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    group: 'Customers',
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'createdAt'],
  },
  auth: true,
  access: {
    create: () => true,
    read: isSelfOrAdmin,
    update: isSelfOrAdmin,
    delete: ({ req }) => (req.user?.collection === 'admins' && req.user.role !== 'staff'),
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'phone', type: 'text' },
    {
      name: 'role',
      type: 'select',
      defaultValue: 'customer',
      options: ['customer', 'staff'],
      access: {
        create: ({ req }) => (req.user?.collection === 'admins' && req.user.role !== 'staff'),
        update: ({ req }) => (req.user?.collection === 'admins' && req.user.role !== 'staff'),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'address',
      type: 'group',
      fields: [
        { name: 'line1', type: 'text' },
        { name: 'barangay', type: 'text' },
        { name: 'city', type: 'text' },
        { name: 'province', type: 'text' },
        { name: 'postalCode', type: 'text' },
      ],
    },
  ],
  versions: false,
}
