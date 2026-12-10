'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
  failManualPayment,
  verifyManualPayment,
} from '@/app/(operations)/admin-payments/actions'

export function PaymentVerificationActions({ orderId }: { orderId: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')

  function run(action: (id: string) => Promise<{ success: boolean; error?: string }>) {
    setError('')
    startTransition(async () => {
      const result = await action(orderId)
      if (result.success) router.refresh()
      else setError(result.error ?? 'Payment update failed.')
    })
  }

  return (
    <div>
      <div className="flex gap-2">
        <button
          disabled={pending}
          onClick={() => run(verifyManualPayment)}
          className="bg-black px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-white disabled:opacity-40"
        >
          Verify & mark paid
        </button>
        <button
          disabled={pending}
          onClick={() => run(failManualPayment)}
          className="border border-black/20 px-3 py-2 text-[9px] font-bold uppercase tracking-wider disabled:opacity-40"
        >
          Reject
        </button>
      </div>
      {error && <p className="mt-2 max-w-56 text-[10px] text-red-700">{error}</p>}
    </div>
  )
}
