'use server'

import { revalidatePath } from 'next/cache'
import { getPayloadAdmin } from '@/lib/admin-auth'
import {
  executeRecordPosSale,
  type PosSaleInput,
  type PosSaleResult,
  type PosSession,
} from '@/lib/pos-sale'

export async function recordPosSale(input: PosSaleInput): Promise<PosSaleResult> {
  const session = await getPayloadAdmin()
  if (!session) return { success: false, error: 'Staff authentication required.' }
  return executeRecordPosSale(
    {
      payload: session.payload,
      user: session.user as PosSession['user'],
    },
    input,
    () => {
      revalidatePath('/staff/dashboard')
      revalidatePath('/staff/inventory')
      revalidatePath('/pos')
      revalidatePath('/admin-dashboard')
      revalidatePath('/admin-inventory')
      revalidatePath('/admin-transactions')
    },
  )
}
