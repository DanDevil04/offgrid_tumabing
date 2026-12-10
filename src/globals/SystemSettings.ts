import type { Access, GlobalConfig } from 'payload'

const adminOnly: Access = ({ req }) => {
  const user = req.user as { collection?: string; role?: string | null } | null
  return user?.collection === 'admins' && (!user.role || user.role === 'admin')
}

export const SystemSettings: GlobalConfig = {
  slug: 'system-settings',
  label: 'System Settings',
  admin: { group: 'Operations' },
  access: {
    read: adminOnly,
    update: adminOnly,
  },
  fields: [
    { name: 'storeName', type: 'text', defaultValue: 'OFFGRID' },
    { name: 'supportEmail', type: 'email', defaultValue: 'support@offgrid.ph' },
    { name: 'supportPhone', type: 'text', defaultValue: '+63 917 555 0147' },
    { name: 'freeShippingThreshold', type: 'number', defaultValue: 3000, min: 0 },
    { name: 'standardShippingFee', type: 'number', defaultValue: 150, min: 0 },
    { name: 'lowStockThreshold', type: 'number', defaultValue: 5, min: 0 },
    { name: 'physicalStoreName', type: 'text', defaultValue: 'OFFGRID Manila Flagship' },
    { name: 'physicalStoreAddress', type: 'textarea', defaultValue: 'Manila, Metro Manila' },
    {
      name: 'gcash',
      type: 'group',
      label: 'GCash payment instructions',
      fields: [
        { name: 'accountName', type: 'text' },
        { name: 'accountNumber', type: 'text' },
        { name: 'instructions', type: 'textarea' },
      ],
    },
    {
      name: 'maya',
      type: 'group',
      label: 'Maya payment instructions',
      fields: [
        { name: 'accountName', type: 'text' },
        { name: 'accountNumber', type: 'text' },
        { name: 'instructions', type: 'textarea' },
      ],
    },
    {
      name: 'codInstructions',
      type: 'textarea',
      defaultValue:
        'Prepare the exact amount when your order arrives. Payment is recorded only after the courier confirms collection.',
    },
    { name: 'manualPaymentDueHours', type: 'number', defaultValue: 48, min: 1 },
    { name: 'maintenanceMode', type: 'checkbox', defaultValue: false },
  ],
}
