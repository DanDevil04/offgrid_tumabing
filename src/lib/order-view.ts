import { appAuth } from '@/lib/app-auth'
import { matchesOrderAccessToken } from '@/lib/order-access'
import { getPayloadClient } from '@/lib/payload'
import { getPayloadAdmin } from '@/lib/admin-auth'

export async function getOrderForViewer(orderNumber: string, token?: string) {
  const payload = await getPayloadClient()
  const [user, admin] = await Promise.all([appAuth.currentUser(), getPayloadAdmin()])
  const result = await payload.find({
    collection: 'orders',
    overrideAccess: true,
    showHiddenFields: true,
    depth: 1,
    limit: 1,
    where: { orderNumber: { equals: orderNumber } },
  })
  const order = result.docs[0]
  if (!order) return null

  const customerId =
    typeof order.customer === 'object' && order.customer
      ? String(order.customer.id)
      : order.customer
        ? String(order.customer)
        : null
  const ownsOrder = Boolean(user && customerId === String(user.id))
  const hasToken = matchesOrderAccessToken(token ?? '', order.paymentAccessTokenHash)
  return ownsOrder || hasToken || Boolean(admin) ? order : null
}

export function canIssueReceipt(order: {
  paymentMethod: string
  paymentStatus?: string | null
  codStatus?: string | null
  channel: string
}) {
  if (order.paymentStatus === 'refunded') return true
  if (order.channel === 'physical-store' && order.paymentMethod === 'cash') {
    return order.paymentStatus === 'paid'
  }
  if (order.paymentMethod === 'cod') {
    return order.codStatus === 'collected' && order.paymentStatus === 'paid'
  }
  return order.paymentStatus === 'paid' || order.paymentStatus === 'refunded'
}
