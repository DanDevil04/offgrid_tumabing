import type { Access, CollectionConfig } from 'payload'

const hasSuperRole = (user: { collection?: string; role?: string | null } | null | undefined) =>
  user?.collection === 'admins' && (!user.role || user.role === 'admin')
const isSuperAdmin: Access = ({ req }) =>
  hasSuperRole(req.user as { collection?: string; role?: string | null } | null)

const selfOrSuperAdmin: Access = ({ req }) => {
  if (hasSuperRole(req.user as { collection?: string; role?: string | null } | null)) return true
  if (req.user?.collection !== 'admins') return false
  return { id: { equals: req.user.id } }
}

export const Admins: CollectionConfig = {
  slug: 'admins',
  access: {
    admin: ({ req }) => req.user?.collection === 'admins' && req.user.role !== 'staff',
    create: isSuperAdmin,
    delete: isSuperAdmin,
    read: selfOrSuperAdmin,
    update: selfOrSuperAdmin,
  },
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      defaultValue: 'admin',
      options: [
        { label: 'Administrator', value: 'admin' },
        { label: 'Manager', value: 'manager' },
        { label: 'Store Staff', value: 'staff' },
      ],
      saveToJWT: true,
      access: {
        create: ({ req }) =>
          req.user?.collection === 'admins' &&
          (!(req.user as { role?: string }).role ||
            (req.user as { role?: string }).role === 'admin'),
        update: ({ req }) =>
          req.user?.collection === 'admins' &&
          (!(req.user as { role?: string }).role ||
            (req.user as { role?: string }).role === 'admin'),
      },
    },
  ],
  versions: false,
}
