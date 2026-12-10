'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useStore } from '@/components/store-provider'
import { Icon } from '@/components/icons'
import { placeOrder } from './actions'

export default function CheckoutPage() {
  const { cart, clearCart } = useStore()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [confirmationUrl, setConfirmationUrl] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'gcash' | 'maya'>('cod')
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  const shipping = subtotal >= 3000 ? 0 : 150

  if (confirmation)
    return (
      <main className="mx-auto grid min-h-[70vh] max-w-3xl place-items-center px-5 text-center">
        <div>
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-black text-white">
            <Icon name="check" className="h-7 w-7" />
          </span>
          <p className="mt-7 text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
            Order confirmed
          </p>
          <h1 className="mt-4 text-5xl font-black uppercase tracking-[-.055em]">
            You&apos;re off grid.
          </h1>
          <p className="mt-5 text-sm leading-6 text-black/55">
            Thanks for your order. Your reference is{' '}
            <strong className="text-black">{confirmation}</strong>. Keep this reference and use
            the website to submit proof or check payment status.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link
              href={confirmationUrl}
              className="border border-black px-6 py-3 text-xs font-bold uppercase tracking-widest"
            >
              View confirmation
            </Link>
            <Link
              href="/shop"
              className="bg-black px-6 py-3 text-xs font-bold uppercase tracking-widest text-white"
            >
              Keep shopping
            </Link>
          </div>
        </div>
      </main>
    )
  if (!cart.length)
    return (
      <main className="mx-auto grid min-h-[65vh] place-items-center px-5 text-center">
        <div>
          <h1 className="text-4xl font-black uppercase">Your bag is empty.</h1>
          <Link
            href="/shop"
            className="mt-6 inline-block bg-black px-7 py-4 text-xs font-bold uppercase tracking-widest text-white"
          >
            Go to shop
          </Link>
        </div>
      </main>
    )

  return (
    <main className="mx-auto max-w-[1200px] px-5 py-12 md:px-8 md:py-16">
      <div className="mb-9 border-b border-black pb-7">
        <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
          Secure checkout
        </p>
        <h1 className="mt-3 text-5xl font-black uppercase tracking-[-.06em]">Checkout</h1>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setError('')
          const data = new FormData(event.currentTarget)
          startTransition(async () => {
            const result = await placeOrder({
              name: String(data.get('name')),
              email: String(data.get('email')),
              phone: String(data.get('phone')),
              line1: String(data.get('line1')),
              barangay: String(data.get('barangay')),
              city: String(data.get('city')),
              province: String(data.get('province')),
              postalCode: String(data.get('postalCode')),
              paymentMethod: String(data.get('paymentMethod')) as 'cod' | 'gcash' | 'maya',
              items: cart.map((item) => ({
                productId: item.product.id,
                size: item.size,
                color: item.color,
                quantity: item.quantity,
              })),
            })
            if (result.success && result.orderNumber) {
              clearCart()
              setConfirmation(result.orderNumber)
              setConfirmationUrl(result.confirmationUrl ?? '/track-order')
            } else setError(result.error ?? 'Order could not be placed.')
          })
        }}
        className="grid gap-12 lg:grid-cols-[1fr_400px]"
      >
        <section className="space-y-10">
          <Fieldset title="Customer information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="name" label="Full name" />
              <Field name="email" label="Email address" type="email" />
              <Field name="phone" label="Contact number" />
            </div>
          </Fieldset>
          <Fieldset title="Delivery address">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field name="line1" label="House no., street, subdivision" />
              </div>
              <Field name="barangay" label="Barangay" />
              <Field name="city" label="City / Municipality" />
              <Field name="province" label="Province" />
              <Field name="postalCode" label="Postal code" />
            </div>
          </Fieldset>
          <Fieldset title="Payment method">
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                ['cod', 'Cash on delivery'],
                ['gcash', 'GCash'],
                ['maya', 'Maya'],
                ] as const
              ).map(([value, label], index) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-center gap-3 border border-black/15 p-4 text-xs font-bold"
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={value}
                    defaultChecked={index === 0}
                    onChange={() => setPaymentMethod(value)}
                    required
                    className="accent-black"
                  />
                  {label}
                </label>
              ))}
              <div
                aria-disabled="true"
                className="border border-black/10 bg-black/[.03] p-4 text-xs text-black/35"
              >
                <span className="block font-bold">Credit / debit card</span>
                <span className="mt-1 block text-[9px] uppercase tracking-wider">
                  Unavailable — no secure gateway configured
                </span>
              </div>
            </div>
            <PaymentMethodNote method={paymentMethod} />
          </Fieldset>
        </section>
        <aside className="h-fit bg-[#ecece6] p-6 md:p-8">
          <h2 className="text-xl font-black uppercase">Your order</h2>
          <div className="mt-6 space-y-5">
            {cart.map((item) => (
              <div
                key={`${item.product.id}-${item.size}-${item.color}`}
                className="flex justify-between gap-4 text-xs"
              >
                <div>
                  <p className="font-bold uppercase">
                    {item.product.name} × {item.quantity}
                  </p>
                  <p className="mt-1 text-black/45">
                    {item.color} / {item.size}
                  </p>
                </div>
                <span>₱{(item.product.price * item.quantity).toLocaleString('en-PH')}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 space-y-3 border-y border-black/15 py-5 text-sm">
            <div className="flex justify-between">
              <span className="text-black/50">Subtotal</span>
              <span>₱{subtotal.toLocaleString('en-PH')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-black/50">Shipping</span>
              <span>{shipping ? `₱${shipping}` : 'Free'}</span>
            </div>
          </div>
          <div className="flex justify-between py-5 font-bold">
            <span>Total</span>
            <span>₱{(subtotal + shipping).toLocaleString('en-PH')}</span>
          </div>
          {error && (
            <p role="alert" className="mb-4 bg-red-50 p-3 text-xs leading-5 text-red-800">
              {error}
            </p>
          )}
          <button
            disabled={pending}
            className="w-full bg-black px-5 py-4 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-50"
          >
            {pending ? 'Placing order...' : 'Place order'}
          </button>
          <p className="mt-4 text-center text-[9px] uppercase tracking-wider text-black/40">
            By placing your order, you agree to our store policies.
          </p>
        </aside>
      </form>
    </main>
  )
}

function PaymentMethodNote({ method }: { method: 'cod' | 'gcash' | 'maya' }) {
  const notes = {
    cod: 'Pay the exact amount to the courier. The order stays pending until collection is confirmed.',
    gcash:
      'Place the order, send the exact total to the OFFGRID GCash account shown on your confirmation, then submit the reference and proof.',
    maya: 'Place the order, send the exact total to the OFFGRID Maya account shown on your confirmation, then submit the reference and proof.',
  }
  return (
    <p className="mt-4 border-l-2 border-black pl-4 text-xs leading-5 text-black/55">
      {notes[method]}
    </p>
  )
}

function Fieldset({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-5 text-xl font-black uppercase">{title}</legend>
      {children}
    </fieldset>
  )
}
function Field({ name, label, type = 'text' }: { name: string; label: string; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider">{label}</span>
      <input
        name={name}
        type={type}
        required
        className="w-full border border-black/20 bg-transparent px-4 py-3.5 text-sm outline-none focus:border-black"
      />
    </label>
  )
}
