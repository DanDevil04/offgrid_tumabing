'use server'

import { getPayloadClient } from '@/lib/payload'
import { appAuth } from '@/lib/app-auth'
import { createOrderAccessToken } from '@/lib/order-access'
import { createUniqueOrderNumber } from '@/lib/order-number'

type CheckoutItem = { productId: string; size: string; color: string; quantity: number }
type CheckoutInput = {
  name: string
  email: string
  phone: string
  line1: string
  barangay: string
  city: string
  province: string
  postalCode: string
  paymentMethod: 'cod' | 'gcash' | 'maya'
  items: CheckoutItem[]
}

export async function placeOrder(
  input: CheckoutInput,
): Promise<{
  success: boolean
  orderNumber?: string
  confirmationUrl?: string
  error?: string
}> {
  const textFields = [
    'name',
    'email',
    'phone',
    'line1',
    'barangay',
    'city',
    'province',
    'postalCode',
  ] as const
  if (textFields.some((field) => !input[field]?.trim()))
    return { success: false, error: 'Complete all required customer and delivery fields.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email))
    return { success: false, error: 'Enter a valid email address.' }
  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 20)
    return { success: false, error: 'Your bag is empty or too large.' }
  if (!['cod', 'gcash', 'maya'].includes(input.paymentMethod))
    return { success: false, error: 'Choose a valid payment method.' }

  const payload = await getPayloadClient()
  const currentUser = await appAuth.currentUser()
  const orderItems: Array<{
    product: number
    name: string
    sku: string
    size: string
    color: string
    quantity: number
    unitPrice: number
  }> = []
  let subtotal = 0

  for (const requested of input.items) {
    if (
      !requested.productId ||
      !Number.isInteger(requested.quantity) ||
      requested.quantity < 1 ||
      requested.quantity > 10
    )
      return { success: false, error: 'One or more quantities are invalid.' }
    let product
    try {
      product = await payload.findByID({
        collection: 'products',
        id: requested.productId,
        depth: 0,
        overrideAccess: false,
      })
    } catch {
      return { success: false, error: 'One or more products in your bag are no longer available.' }
    }
    const variants = product.variants ?? []
    const variant = variants.find(
      (entry) => entry.size === requested.size && entry.color === requested.color,
    )
    if (!variant || variant.onlineStock < requested.quantity)
      return {
        success: false,
        error: `${product.name} no longer has enough stock in ${requested.size} / ${requested.color}.`,
      }
    subtotal += product.price * requested.quantity
    orderItems.push({
      product: product.id,
      name: product.name,
      sku: product.sku,
      size: requested.size,
      color: requested.color,
      quantity: requested.quantity,
      unitPrice: product.price,
    })
  }

  const shipping = subtotal >= 3000 ? 0 : 150
  const orderNumber = await createUniqueOrderNumber(payload, 'online')
  const access = createOrderAccessToken()
  await payload.create({
    collection: 'orders',
    overrideAccess: false,
    user: currentUser ?? undefined,
    context: { trustedOrderCreation: true },
    data: {
      orderNumber,
      customer: currentUser?.id,
      customerName: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      paymentAccessTokenHash: access.hash,
      phone: input.phone.trim(),
      deliveryAddress: {
        line1: input.line1.trim(),
        barangay: input.barangay.trim(),
        city: input.city.trim(),
        province: input.province.trim(),
        postalCode: input.postalCode.trim(),
      },
      items: orderItems,
      subtotal,
      shipping,
      total: subtotal + shipping,
      paymentMethod: input.paymentMethod,
      channel: 'online',
    },
  })

  return {
    success: true,
    orderNumber,
    confirmationUrl: `/order-confirmation/${encodeURIComponent(orderNumber)}?token=${access.token}`,
  }
}
