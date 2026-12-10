import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { PaymentProofForm } from '@/components/payment-proof-form'
import { canIssueReceipt } from '@/lib/order-view'
import { getPaymentInstructions, isManualPaymentMethod } from '@/lib/payment-instructions'

const statusSteps = ['pending', 'confirmed', 'processing', 'shipped', 'completed']

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>
}) {
  const user = await appAuth.currentUser()
  if (!user) redirect('/login')
  const { orderNumber } = await params
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'orders',
    overrideAccess: false,
    user,
    where: {
      and: [{ orderNumber: { equals: orderNumber } }, { customer: { equals: user.id } }],
    },
    limit: 1,
    depth: 1,
  })
  const order = result.docs[0]
  if (!order) notFound()
  const activeIndex =
    order.status === 'cancelled' ? -1 : statusSteps.indexOf(order.status ?? 'pending')
  const instructions = await getPaymentInstructions(order.paymentMethod)
  const manual = isManualPaymentMethod(order.paymentMethod)
  const hasProof = Boolean(order.paymentProofUpload || order.paymentProof)
  const receiptReady = canIssueReceipt(order)
  return (
    <main className="mx-auto min-h-[70vh] max-w-[980px] px-5 py-12 md:px-8 md:py-16">
      <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
        Order tracking
      </p>
      <div className="mt-3 flex flex-col justify-between gap-5 border-b border-black pb-7 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-[-.05em]">{order.orderNumber}</h1>
          <p className="mt-2 text-xs text-black/45">
            Placed {new Date(order.createdAt).toLocaleDateString('en-PH', { dateStyle: 'long' })}
          </p>
        </div>
        <p className="text-sm font-bold uppercase">{order.status}</p>
      </div>
      {order.status === 'cancelled' ? (
        <p className="mt-8 bg-red-50 p-5 text-sm text-red-800">This order was cancelled.</p>
      ) : (
        <div className="mt-10 grid grid-cols-5 gap-2">
          {statusSteps.map((status, index) => (
            <div key={status}>
              <div className={`h-1 ${index <= activeIndex ? 'bg-black' : 'bg-black/10'}`} />
              <p className="mt-3 text-[8px] font-bold uppercase tracking-wider text-black/50">
                {status}
              </p>
            </div>
          ))}
        </div>
      )}
      <section className="mt-12 grid gap-10 md:grid-cols-[1fr_320px]">
        <div>
          <h2 className="text-lg font-black uppercase">Order items</h2>
          <div className="mt-4 border-t border-black">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex justify-between border-b border-black/10 py-4 text-sm"
              >
                <div>
                  <p className="font-bold uppercase">{item.name}</p>
                  <p className="mt-1 text-xs text-black/45">
                    {item.color} / {item.size} × {item.quantity}
                  </p>
                </div>
                <p>₱{(item.unitPrice * item.quantity).toLocaleString('en-PH')}</p>
              </div>
            ))}
          </div>
        </div>
        <aside className="bg-[#ecece6] p-6 text-sm">
          <h2 className="font-black uppercase">Summary</h2>
          <div className="mt-5 space-y-3">
            <div className="flex justify-between">
              <span className="text-black/50">Subtotal</span>
              <span>₱{order.subtotal.toLocaleString('en-PH')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-black/50">Shipping</span>
              <span>₱{order.shipping.toLocaleString('en-PH')}</span>
            </div>
            <div className="flex justify-between border-t border-black/15 pt-4 font-bold">
              <span>Total</span>
              <span>₱{order.total.toLocaleString('en-PH')}</span>
            </div>
          </div>
          <div className="mt-5 border-t border-black/15 pt-4">
            <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">
              Payment
            </p>
            <p className="mt-2 font-bold uppercase">{order.paymentMethod}</p>
            <p className="mt-1 text-xs uppercase text-black/50">{order.paymentStatus}</p>
          </div>
          {receiptReady && (
            <Link
              href={`/receipts/${encodeURIComponent(order.orderNumber)}`}
              className="mt-5 block bg-black px-4 py-3 text-center text-[10px] font-bold uppercase tracking-widest text-white"
            >
              Print official receipt
            </Link>
          )}
        </aside>
      </section>
      {manual && order.paymentStatus !== 'paid' && (
        <section className="mt-10 grid gap-6 border-t border-black pt-8 md:grid-cols-[1fr_340px]">
          <div>
            <h2 className="text-lg font-black uppercase">{instructions.label} instructions</h2>
            <div className="mt-4 text-sm leading-7 text-black/60">
              {instructions.lines.length ? (
                instructions.lines.map((line) => <p key={line}>{line}</p>)
              ) : (
                <p>Contact OFFGRID for verified account details before sending funds.</p>
              )}
              <p className="mt-3 font-bold text-black">
                Transfer exactly ₱{order.total.toLocaleString('en-PH')} and keep the reference.
              </p>
            </div>
          </div>
          {hasProof ? (
            <div className="border border-black p-5 text-xs leading-5">
              <strong className="block uppercase">Proof awaiting review</strong>
              Payment remains unverified until OFFGRID staff approves it.
            </div>
          ) : (
            <PaymentProofForm orderNumber={order.orderNumber} token="" />
          )}
        </section>
      )}
    </main>
  )
}
