import { randomBytes } from 'node:crypto'
import type { Payload } from 'payload'

export async function createUniqueOrderNumber(
  payload: Payload,
  channel: 'online' | 'physical-store',
) {
  const prefix = channel === 'physical-store' ? 'POS' : 'OG'
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '')

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = randomBytes(4).toString('hex').toUpperCase()
    const orderNumber = `${prefix}-${date}-${suffix}`
    const existing = await payload.count({
      collection: 'orders',
      overrideAccess: true,
      where: { orderNumber: { equals: orderNumber } },
    })
    if (existing.totalDocs === 0) return orderNumber
  }

  throw new Error('Unable to allocate a unique order number. Please try again.')
}
