import { createHash, randomBytes } from 'node:crypto'
import type { Payload } from 'payload'

const POS_REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{16,128}$/

export function isValidPosRequestId(requestId: unknown): requestId is string {
  return typeof requestId === 'string' && POS_REQUEST_ID_PATTERN.test(requestId.trim())
}

/**
 * Derives a stable, date-independent 128-bit (32 uppercase hex) order number
 * from (userId, requestId) so retries across midnight always map to the same
 * UNIQUE(orderNumber) record across serverless instances.
 */
export function deriveIdempotentPosOrderNumber(userId: string | number, requestId: string) {
  const normalized = requestId.trim()
  if (!POS_REQUEST_ID_PATTERN.test(normalized)) {
    throw new Error('Invalid POS request identifier.')
  }
  const digest = createHash('sha256')
    .update(`offgrid:pos:v1:${String(userId)}:${normalized}`)
    .digest('hex')
    .slice(0, 32)
    .toUpperCase()
  return `POS-${digest}`
}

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
