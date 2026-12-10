'use client'

import { useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import type { StoreProduct } from '@/lib/store-types'
import { recordPosSale } from '@/app/(operations)/pos/actions'
import { Icon } from '@/components/icons'

type PosItem = { product: StoreProduct; size: string; color: string; quantity: number }

export function PosTerminal({ products }: { products: StoreProduct[] }) {
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<PosItem[]>([])
  const payment = 'cash' as const
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState('')
  const [receipt, setReceipt] = useState<string | null>(null)
  const visible = useMemo(
    () =>
      products.filter(
        (product) =>
          product.name.toLowerCase().includes(query.toLowerCase()) ||
          product.sku.toLowerCase().includes(query.toLowerCase()),
      ),
    [products, query],
  )
  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0)

  function add(product: StoreProduct) {
    const variant = product.variants.find((entry) => entry.storeStock > 0)
    if (!variant) return setMessage(`${product.name} is out of physical-store stock.`)
    setMessage('')
    setReceipt(null)
    setCart((current) => [
      ...current,
      { product, size: variant.size, color: variant.color, quantity: 1 },
    ])
  }

  return (
    <div className="grid min-h-[calc(100vh-104px)] xl:grid-cols-[1fr_390px]">
      <section className="p-5 md:p-8">
        <div className="flex flex-col justify-between gap-5 border-b border-black/10 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.25em] text-black/40">
              Physical store / Register 01
            </p>
            <h1 className="mt-2 text-4xl font-black uppercase tracking-[-.055em]">Point of sale</h1>
          </div>
          <label className="flex w-full max-w-sm items-center border border-black/20 bg-white px-4">
            <Icon name="search" className="h-4 w-4" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search style or SKU"
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none"
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-6 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((product) => {
            const stock = product.variants.reduce((sum, variant) => sum + variant.storeStock, 0)
            return (
              <button
                key={product.id}
                onClick={() => add(product)}
                className="bg-white p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-40"
                disabled={!stock}
              >
                <div className="mb-8 flex justify-between text-[9px] uppercase tracking-wider text-black/40">
                  <span>{product.sku}</span>
                  <span>{stock} left</span>
                </div>
                <p className="text-xs font-bold uppercase">{product.name}</p>
                <p className="mt-2 text-sm font-black">₱{product.price.toLocaleString('en-PH')}</p>
              </button>
            )
          })}
        </div>
        {!visible.length && (
          <p className="py-24 text-center text-xs text-black/40">No matching products.</p>
        )}
      </section>
      <aside className="flex flex-col border-l border-black/10 bg-white p-5 md:p-7">
        <div className="flex justify-between border-b border-black/10 pb-5">
          <h2 className="text-xl font-black uppercase">Current sale</h2>
          <button
            onClick={() => setCart([])}
            className="text-[9px] font-bold uppercase tracking-widest text-black/40"
          >
            Clear
          </button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto py-5">
          {cart.map((item, index) => (
            <div key={`${item.product.id}-${index}`} className="border-b border-black/10 pb-5">
              <div className="flex justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase">{item.product.name}</p>
                  <p className="mt-1 text-[10px] text-black/40">
                    {item.size} / {item.color}
                  </p>
                </div>
                <p className="text-xs font-bold">
                  ₱{(item.product.price * item.quantity).toLocaleString('en-PH')}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() =>
                      setCart((current) =>
                        current.map((entry, i) =>
                          i === index
                            ? { ...entry, quantity: Math.max(1, entry.quantity - 1) }
                            : entry,
                        ),
                      )
                    }
                  >
                    <Icon name="minus" className="h-3 w-3" />
                  </button>
                  <span className="text-xs">{item.quantity}</span>
                  <button
                    onClick={() =>
                      setCart((current) =>
                        current.map((entry, i) =>
                          i === index ? { ...entry, quantity: entry.quantity + 1 } : entry,
                        ),
                      )
                    }
                  >
                    <Icon name="plus" className="h-3 w-3" />
                  </button>
                </div>
                <button onClick={() => setCart((current) => current.filter((_, i) => i !== index))}>
                  <Icon name="trash" className="h-3.5 w-3.5 text-black/35" />
                </button>
              </div>
            </div>
          ))}
          {!cart.length && (
            <div className="py-20 text-center">
              <p className="text-xs font-bold uppercase">No items selected</p>
              <p className="mt-2 text-[10px] text-black/40">Choose a product to start a sale.</p>
            </div>
          )}
        </div>
        <div className="border-t border-black pt-5">
          <div className="flex justify-between text-2xl font-black">
            <span>Total</span>
            <span>₱{total.toLocaleString('en-PH')}</span>
          </div>
          <div className="mt-5 border border-black bg-black px-4 py-3 text-center text-[9px] font-bold uppercase tracking-wider text-white">
            Cash payment
          </div>
          {message && (
            <p className="mt-4 bg-amber-50 p-3 text-xs leading-5 text-amber-900">{message}</p>
          )}
          {receipt && (
            <Link
              href={`/pos/receipt/${receipt}`}
              target="_blank"
              className="mt-3 block border border-black py-3 text-center text-[10px] font-bold uppercase tracking-widest"
            >
              Open printable receipt
            </Link>
          )}
          <button
            disabled={!cart.length || pending}
            onClick={() =>
              startTransition(async () => {
                const result = await recordPosSale({
                  paymentMethod: payment,
                  items: cart.map((item) => ({
                    productId: item.product.id,
                    size: item.size,
                    color: item.color,
                    quantity: item.quantity,
                  })),
                })
                if (result.success) {
                  setMessage(`Receipt ${result.receipt} generated. Inventory updated.`)
                  setReceipt(result.receipt ?? null)
                  setCart([])
                } else setMessage(result.error ?? 'Sale could not be recorded.')
              })
            }
            className="mt-4 w-full bg-black py-4 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-30"
          >
            {pending ? 'Processing...' : 'Complete sale & receipt'}
          </button>
        </div>
      </aside>
    </div>
  )
}
