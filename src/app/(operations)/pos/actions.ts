'use server'

import { getPayloadAdmin } from '@/lib/admin-auth'
import { createUniqueOrderNumber } from '@/lib/order-number'

export async function recordPosSale(input: {
  paymentMethod: 'cash'
  items: Array<{ productId: string; size: string; color: string; quantity: number }>
}) {
  const session = await getPayloadAdmin()
  if (!session) return { success: false, error: 'Staff authentication required.' }
  if (
    !input.items.length ||
    input.items.some((item) => !Number.isSafeInteger(item.quantity) || item.quantity < 1) ||
    input.paymentMethod !== 'cash'
  )
    return { success: false, error: 'Add items and select payment.' }
  let subtotal = 0
  const lines = []
  for (const requested of input.items) {
    const product = await session.payload.findByID({
      collection: 'products',
      id: requested.productId,
      depth: 0,
      overrideAccess: false,
      user: session.user,
    })
    const variant = (product.variants ?? []).find(
      (entry) => entry.size === requested.size && entry.color === requested.color,
    )
    if (product.availability !== 'active' || !variant || variant.storeStock < requested.quantity)
      return { success: false, error: `Insufficient store stock for ${product.name}.` }
    subtotal += product.price * requested.quantity
    lines.push({
      product: product.id,
      name: product.name,
      sku: product.sku,
      size: requested.size,
      color: requested.color,
      quantity: requested.quantity,
      unitPrice: product.price,
    })
  }
  const orderNumber = await createUniqueOrderNumber(session.payload, 'physical-store')
  await session.payload.create({
    collection: 'orders',
    overrideAccess: false,
    user: session.user,
    context: { trustedOrderCreation: true },
    data: {
      orderNumber,
      customerName: 'Walk-in customer',
      email: 'walkin@offgrid.ph',
      phone: 'N/A',
      deliveryAddress: {
        line1: 'OFFGRID Flagship',
        barangay: 'Physical Store',
        city: 'Manila',
        province: 'Metro Manila',
        postalCode: '1000',
      },
      items: lines,
      subtotal,
      shipping: 0,
      total: subtotal,
      paymentMethod: input.paymentMethod,
      channel: 'physical-store',
      status: 'completed',
    },
  })
  return { success: true, receipt: orderNumber }
}
