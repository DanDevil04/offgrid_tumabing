import type { Payload } from 'payload'
import type { Admin } from '@/payload-types'
import { deriveIdempotentPosOrderNumber, isValidPosRequestId } from '@/lib/order-number'

// Single-process serialization fallback for local SQLite development.
// On PostgreSQL (Vercel/Supabase), cross-instance concurrency is enforced at the
// database level via fail-closed pg_advisory_xact_lock in Orders.beforeChange
// and UNIQUE(orderNumber).
let sqlitePosQueue: Promise<unknown> = Promise.resolve()

function serializeForSqlite<T>(fn: () => Promise<T>): Promise<T> {
  const run = sqlitePosQueue.then(fn, fn)
  sqlitePosQueue = run.catch(() => undefined)
  return run
}

export type PosSaleInput = {
  paymentMethod: 'cash'
  requestId: string
  items: Array<{ productId: string; size: string; color: string; quantity: number }>
}

export type PosSaleResult = { success: boolean; receipt?: string; error?: string }

export type PosSession = {
  payload: Payload
  user: Admin & { collection: 'admins' }
}

async function findExistingPosReceipt(payload: Payload, orderNumber: string): Promise<string | null> {
  const existing = await payload.find({
    collection: 'orders',
    overrideAccess: true,
    limit: 1,
    depth: 0,
    where: {
      and: [
        { orderNumber: { equals: orderNumber } },
        { channel: { equals: 'physical-store' } },
      ],
    },
  })
  return existing.docs[0]?.orderNumber ?? null
}

/**
 * Core POS sale execution shared by the Next.js server action and isolated QA tests.
 * Requires a validated client requestId and resolves simultaneous identical retries
 * to the same committed receipt even when only 1 unit of stock remained.
 */
export async function executeRecordPosSale(
  session: PosSession,
  input: PosSaleInput,
  onSuccessRevalidate?: () => void,
): Promise<PosSaleResult> {
  if (!isValidPosRequestId(input.requestId)) {
    return {
      success: false,
      error: 'A valid transaction request ID (16-128 alphanumeric/hyphen/underscore chars) is required.',
    }
  }
  if (
    !input.items.length ||
    input.items.some(
      (item) =>
        !item.productId ||
        !item.size ||
        !item.color ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1,
    ) ||
    input.paymentMethod !== 'cash'
  ) {
    return { success: false, error: 'Add items and select payment.' }
  }

  const orderNumber = deriveIdempotentPosOrderNumber(session.user.id, input.requestId)

  const executeSale = async (): Promise<PosSaleResult> => {
    try {
      // Cross-instance idempotency fast path via indexed UNIQUE(orderNumber).
      const alreadyCommitted = await findExistingPosReceipt(session.payload, orderNumber)
      if (alreadyCommitted) {
        return { success: true, receipt: alreadyCommitted }
      }

      // Aggregate duplicate (productId, size, color) entries before validation
      const aggregated = new Map<
        string,
        { productId: string; size: string; color: string; quantity: number }
      >()
      for (const item of input.items) {
        const key = `${item.productId}::${item.size}::${item.color}`
        const prev = aggregated.get(key)
        if (prev) prev.quantity += item.quantity
        else aggregated.set(key, { ...item })
      }

      let subtotal = 0
      const lines = []
      for (const requested of aggregated.values()) {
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
        if (product.availability !== 'active' || !variant || variant.storeStock < requested.quantity) {
          // If a concurrent retry with the exact same requestId just consumed the last unit
          // and committed this orderNumber, resolve cleanly to that receipt.
          const committedDuringCheck = await findExistingPosReceipt(session.payload, orderNumber)
          if (committedDuringCheck) {
            return { success: true, receipt: committedDuringCheck }
          }
          return {
            success: false,
            error: `Insufficient store stock for ${product.name} (${requested.size} / ${requested.color}).`,
          }
        }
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

      onSuccessRevalidate?.()
      return { success: true, receipt: orderNumber }
    } catch (error) {
      // Recover cleanly if a concurrent instance with the exact same requestId committed first
      // (either causing a UNIQUE(orderNumber) violation or exhausting the last stock unit).
      const committedByRace = await findExistingPosReceipt(session.payload, orderNumber)
      if (committedByRace) {
        return { success: true, receipt: committedByRace }
      }
      const message = error instanceof Error ? error.message : 'Sale could not be recorded.'
      return { success: false, error: message }
    }
  }

  const dbName = (session.payload.db as { name?: string }).name
  return dbName === 'postgres' ? executeSale() : serializeForSqlite(executeSale)
}
