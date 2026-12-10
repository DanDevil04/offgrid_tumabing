'use client'

import { useActionState } from 'react'
import { submitPaymentProof } from '@/app/(frontend)/order-confirmation/[orderNumber]/actions'

export function PaymentProofForm({
  orderNumber,
  token,
}: {
  orderNumber: string
  token: string
}) {
  const [state, action, pending] = useActionState(submitPaymentProof, { success: false })

  if (state.success) {
    return (
      <div className="border border-black bg-white p-5">
        <p className="text-xs font-black uppercase">Proof submitted</p>
        <p className="mt-2 text-xs leading-5 text-black/55">
          Payment remains unverified until an OFFGRID administrator reviews the reference and
          uploaded proof.
        </p>
      </div>
    )
  }

  return (
    <form action={action} className="space-y-4 border border-black/15 bg-white p-5">
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <input type="hidden" name="token" value={token} />
      <label className="block">
        <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
          Payment reference
        </span>
        <input
          name="reference"
          required
          minLength={4}
          maxLength={80}
          className="w-full border border-black/20 px-4 py-3 text-sm outline-none focus:border-black"
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
          Screenshot or PDF
        </span>
        <input
          name="proof"
          type="file"
          required
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="w-full border border-black/20 p-3 text-xs file:mr-4 file:border-0 file:bg-black file:px-4 file:py-2 file:text-[10px] file:font-bold file:uppercase file:text-white"
        />
      </label>
      {state.error && (
        <p role="alert" className="bg-red-50 p-3 text-xs text-red-800">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="w-full bg-black px-5 py-4 text-[10px] font-bold uppercase tracking-widest text-white disabled:opacity-50"
      >
        {pending ? 'Submitting...' : 'Submit for verification'}
      </button>
    </form>
  )
}
