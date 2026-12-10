'use server'

import { getPayloadClient } from '@/lib/payload'

export async function findTrackedOrder(input: { orderNumber: string; email: string }) {
  const orderNumber = input.orderNumber.trim().toUpperCase()
  const email = input.email.trim().toLowerCase()
  if (orderNumber.length < 5 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { success: false, error: 'Enter a valid order number and email address.' }
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'orders',
    overrideAccess: true,
    where: { and: [{ orderNumber: { equals: orderNumber } }, { email: { equals: email } }] },
    limit: 1,
    depth: 0,
  })
  const order = result.docs[0]
  if (!order) return { success: false, error: 'No matching order was found.' }
  return {
    success: true,
    order: {
      orderNumber: order.orderNumber,
      status: order.status ?? 'pending',
      createdAt: order.createdAt,
      total: order.total,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    },
  }
}
