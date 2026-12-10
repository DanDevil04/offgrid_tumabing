'use server'

import { appAuth } from '@/lib/app-auth'
import { matchesOrderAccessToken } from '@/lib/order-access'
import { getPayloadClient } from '@/lib/payload'
import { isManualPaymentMethod } from '@/lib/payment-instructions'

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])

export async function submitPaymentProof(
  _previous: { success: boolean; error?: string },
  formData: FormData,
) {
  const orderNumber = String(formData.get('orderNumber') ?? '').trim()
  const token = String(formData.get('token') ?? '')
  const reference = String(formData.get('reference') ?? '').trim()
  const proof = formData.get('proof')

  if (reference.length < 4 || reference.length > 80) {
    return { success: false, error: 'Enter a valid payment reference.' }
  }
  if (!(proof instanceof File) || !proof.size) {
    return { success: false, error: 'Attach a payment screenshot or PDF.' }
  }
  if (proof.size > 5 * 1024 * 1024 || !allowedTypes.has(proof.type)) {
    return { success: false, error: 'Use a JPG, PNG, WebP or PDF no larger than 5 MB.' }
  }

  const payload = await getPayloadClient()
  const user = await appAuth.currentUser()
  const found = await payload.find({
    collection: 'orders',
    overrideAccess: true,
    showHiddenFields: true,
    depth: 0,
    limit: 1,
    where: { orderNumber: { equals: orderNumber } },
  })
  const order = found.docs[0]
  if (!order || !isManualPaymentMethod(order.paymentMethod)) {
    return { success: false, error: 'This order does not accept manual payment proof.' }
  }

  const customerId =
    typeof order.customer === 'object' && order.customer
      ? String(order.customer.id)
      : order.customer
        ? String(order.customer)
        : null
  const authorized =
    matchesOrderAccessToken(token, order.paymentAccessTokenHash) ||
    Boolean(user && customerId === String(user.id))
  if (!authorized) return { success: false, error: 'Order access could not be verified.' }
  if (['paid', 'refunded'].includes(order.paymentStatus ?? '')) {
    return { success: false, error: 'This payment is already closed.' }
  }

  const upload = await payload.create({
    collection: 'payment-proofs',
    overrideAccess: false,
    context: { trustedPaymentProofUpload: true },
    data: { order: order.id },
    file: {
      data: Buffer.from(await proof.arrayBuffer()),
      mimetype: proof.type,
      name: proof.name.replace(/[^a-zA-Z0-9._-]/g, '-'),
      size: proof.size,
    },
  })

  await payload.update({
    collection: 'orders',
    id: order.id,
    overrideAccess: false,
    context: { trustedPaymentProofUpload: true },
    data: {
      paymentReference: reference,
      paymentProofUpload: upload.id,
      paymentStatus: 'for-verification',
    },
  })

  return { success: true }
}
