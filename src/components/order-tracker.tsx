'use client'

import { useState, useTransition } from 'react'
import { findTrackedOrder } from '@/app/(frontend)/track-order/actions'

type TrackedOrder = {
  orderNumber: string
  status: string
  createdAt: string
  total: number
  itemCount: number
}

export function OrderTracker() {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  return (
    <div className="mx-auto max-w-xl">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setError('')
          setOrder(null)
          startTransition(async () => {
            const result = await findTrackedOrder({
              orderNumber: String(data.get('orderNumber')),
              email: String(data.get('email')),
            })
            if (result.success && result.order) setOrder(result.order)
            else setError(result.error ?? 'Order not found.')
          })
        }}
        className="space-y-5"
      >
        <TrackerField name="orderNumber" label="Order number" placeholder="OG-XXXXXXXX" />
        <TrackerField name="email" label="Email used at checkout" type="email" />
        {error && <p className="bg-red-50 p-3 text-xs text-red-800">{error}</p>}
        <button
          disabled={pending}
          className="w-full bg-black py-4 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-50"
        >
          {pending ? 'Searching...' : 'Track order'}
        </button>
      </form>
      {order && (
        <div className="mt-8 border border-black p-6">
          <div className="flex justify-between gap-4">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">Order</p>
              <p className="mt-2 font-black">{order.orderNumber}</p>
            </div>
            <span className="h-fit bg-black px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-white">
              {order.status}
            </span>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4 border-t border-black/10 pt-5 text-xs">
            <div>
              <p className="text-black/40">Placed</p>
              <p className="mt-1 font-bold">
                {new Date(order.createdAt).toLocaleDateString('en-PH')}
              </p>
            </div>
            <div>
              <p className="text-black/40">Items</p>
              <p className="mt-1 font-bold">{order.itemCount}</p>
            </div>
            <div>
              <p className="text-black/40">Total</p>
              <p className="mt-1 font-bold">₱{order.total.toLocaleString('en-PH')}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function TrackerField({
  name,
  label,
  type = 'text',
  placeholder,
}: {
  name: string
  label: string
  type?: string
  placeholder?: string
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider">{label}</span>
      <input
        name={name}
        type={type}
        required
        placeholder={placeholder}
        className="w-full border border-black/20 bg-transparent px-4 py-3.5 text-sm uppercase outline-none placeholder:text-black/25 focus:border-black"
      />
    </label>
  )
}
