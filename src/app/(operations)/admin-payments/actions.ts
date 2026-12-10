'use server'

import { requirePayloadAdmin } from '@/lib/admin-auth'
import { isManualPaymentMethod } from '@/lib/payment-instructions'

export async function verifyManualPayment(orderId: string) {
  const session = await requirePayloadAdmin(['admin', 'manager'])
  const order = await session.payload.findByID({
    collection: 'orders',
    id: orderId,
    depth: 0,
    overrideAccess: false,
    user: session.user,
  })
  if (!isManualPaymentMethod(order.paymentMethod)) {
    return { success: false, error: 'This is not a manual payment.' }
  }
  if (!order.paymentReference || !order.paymentProofUpload) {
    return { success: false, error: 'Reference and private proof are required.' }
  }

  await session.payload.update({
    collection: 'orders',
    id: order.id,
    overrideAccess: false,
    user: session.user,
    context: { trustedPaymentVerification: true },
    data: { paymentStatus: 'paid' },
  })
  return { success: true }
}

export async function failManualPayment(orderId: string) {
  const session = await requirePayloadAdmin(['admin', 'manager'])
  const order = await session.payload.findByID({
    collection: 'orders',
    id: orderId,
    depth: 0,
    overrideAccess: false,
    user: session.user,
  })
  if (!isManualPaymentMethod(order.paymentMethod) || order.paymentStatus === 'paid') {
    return { success: false, error: 'This payment can no longer be rejected.' }
  }
  await session.payload.update({
    collection: 'orders',
    id: order.id,
    overrideAccess: false,
    user: session.user,
    data: { paymentStatus: 'failed' },
  })
  return { success: true }
}
