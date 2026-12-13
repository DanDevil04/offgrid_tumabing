import type { CollectionConfig } from 'payload'

const adminsOnly = ({ req }: { req: { user?: { collection?: string; role?: string | null } | null } }) =>
  (req.user?.collection === 'admins' && req.user.role !== 'staff')

export const InventoryAdjustments: CollectionConfig = {
  slug: 'inventory-adjustments',
  admin: {
    group: 'Operations',
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'product', 'location', 'quantity', 'reason', 'createdAt'],
  },
  access: {
    create: adminsOnly,
    read: adminsOnly,
    update: () => false,
    delete: () => false,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation !== 'create' || !data) return data

        const productId =
          typeof data.product === 'object' && data.product
            ? String(data.product.id)
            : String(data.product)
        const product = await req.payload.findByID({
          collection: 'products',
          id: productId,
          depth: 0,
          overrideAccess: true,
          req,
        })
        const stockField = data.location === 'physical-store' ? 'storeStock' : 'onlineStock'
        const quantity = Number(data.quantity)
        const delta =
          data.reason === 'sale' || data.reason === 'damage'
            ? -Math.abs(quantity)
            : data.reason === 'correction'
              ? quantity
              : Math.abs(quantity)
        let matched = false
        const variants = (product.variants ?? []).map((variant) => {
          if (variant.size !== data.size || variant.color !== data.color) return variant
          matched = true
          const nextStock = variant[stockField] + delta
          if (nextStock < 0) {
            throw new Error(
              `Adjustment would make ${product.name} (${variant.size} / ${variant.color}) negative.`,
            )
          }
          return { ...variant, [stockField]: nextStock }
        })

        if (!matched) {
          throw new Error(
            `Variant ${data.size} / ${data.color} does not exist on ${product.name}.`,
          )
        }

        await req.payload.update({
          collection: 'products',
          id: productId,
          data: { variants },
          context: { inventoryAdjustment: true },
          overrideAccess: true,
          req,
        })
        return data
      },
    ],
  },
  fields: [
    { name: 'reference', type: 'text', required: true, unique: true },
    { name: 'product', type: 'relationship', relationTo: 'products', required: true },
    { name: 'size', type: 'text', required: true },
    { name: 'color', type: 'text', required: true },
    { name: 'location', type: 'select', required: true, options: ['online', 'physical-store'] },
    { name: 'quantity', type: 'number', required: true },
    {
      name: 'reason',
      type: 'select',
      required: true,
      options: ['restock', 'sale', 'return', 'damage', 'correction'],
    },
    { name: 'notes', type: 'textarea' },
  ],
  versions: false,
}
