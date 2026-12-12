import type { CollectionConfig } from 'payload'

const isAdminUser = ({ req }: { req: { user?: { collection?: string; role?: string | null } | null } }) =>
  (req.user?.collection === 'admins' && req.user.role !== 'staff')

export const ContactSubmissions: CollectionConfig = {
  slug: 'contact-submissions',
  admin: {
    group: 'Customers',
    useAsTitle: 'subject',
    defaultColumns: ['name', 'email', 'subject', 'status', 'createdAt'],
  },
  access: {
    create: () => true,
    read: isAdminUser,
    update: isAdminUser,
    delete: isAdminUser,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text' },
    {
      name: 'subject',
      type: 'select',
      required: true,
      options: ['order-support', 'product-question', 'returns', 'collaboration', 'other'],
    },
    { name: 'message', type: 'textarea', required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: ['new', 'in-progress', 'resolved'],
      access: {
        create: isAdminUser,
        update: isAdminUser,
      },
      admin: { position: 'sidebar' },
    },
  ],
  versions: false,
}
