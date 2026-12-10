import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PaymentProofForm } from '@/components/payment-proof-form'
import { canIssueReceipt, getOrderForViewer } from '@/lib/order-view'
import { getPaymentInstructions, isManualPaymentMethod } from '@/lib/payment-instructions'

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const { orderNumber } = await params
  const query = await searchParams
  const token = typeof query.token === 'string' ? query.token : ''
  const order = await getOrderForViewer(orderNumber, token)
  if (!order) notFound()

  const instructions = await getPaymentInstructions(order.paymentMethod)
  const manual = isManualPaymentMethod(order.paymentMethod)
  const hasProof = Boolean(order.paymentProofUpload || order.paymentProof)
  const receiptReady = canIssueReceipt(order)
  const tokenQuery = token ? `?token=${encodeURIComponent(token)}` : ''

  return (
    <main className="mx-auto min-h-[75vh] max-w-4xl px-5 py-12 md:px-8 md:py-16">
      <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
        Order confirmation
      </p>
      <div className="mt-3 border-b border-black pb-7">
        <h1 className="text-4xl font-black uppercase tracking-[-.05em]">{order.orderNumber}</h1>
        <p className="mt-3 text-sm text-black/55">
          Your order is recorded. Payment status:{' '}
          <strong className="uppercase text-black">{order.paymentStatus}</strong>
        </p>
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-[1fr_340px]">
        <section>
          <h2 className="text-lg font-black uppercase">{instructions.label} instructions</h2>
          <div className="mt-4 border-l-2 border-black pl-5 text-sm leading-7 text-black/65">
            {instructions.lines.length ? (
              instructions.lines.map((line) => <p key={line}>{line}</p>)
            ) : (
              <p>
                Payment account details have not been published. Contact OFFGRID before sending
                funds; do not transfer to an unconfirmed account.
              </p>
            )}
            {manual && (
              <p className="mt-3 font-bold text-black">
                Send exactly ₱{order.total.toLocaleString('en-PH')} and use {order.orderNumber} as
                your order reference.
              </p>
            )}
          </div>

          <h2 className="mt-10 text-lg font-black uppercase">Order items</h2>
          <div className="mt-4 border-t border-black">
            {(order.items ?? []).map((item) => (
              <div
                key={item.id}
                className="flex justify-between border-b border-black/10 py-4 text-sm"
              >
                <span className="font-bold uppercase">
                  {item.name} × {item.quantity}
                </span>
                <span>₱{(item.unitPrice * item.quantity).toLocaleString('en-PH')}</span>
              </div>
            ))}
          </div>
        </section>

        <aside className="space-y-5">
          <div className="bg-[#ecece6] p-6">
            <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">Total</p>
            <p className="mt-3 text-3xl font-black">₱{order.total.toLocaleString('en-PH')}</p>
            <p className="mt-4 text-[10px] uppercase leading-5 text-black/45">
              An order confirmation is not proof of payment.
            </p>
          </div>

          {manual && !hasProof && (
            <PaymentProofForm orderNumber={order.orderNumber} token={token} />
          )}
          {manual && hasProof && order.paymentStatus !== 'paid' && (
            <div className="border border-black p-5 text-xs leading-5">
              <strong className="block uppercase">Proof awaiting review</strong>
              OFFGRID will not mark this order paid until an administrator verifies the transfer.
            </div>
          )}
          {receiptReady ? (
            <Link
              href={`/receipts/${encodeURIComponent(order.orderNumber)}${tokenQuery}`}
              className="block bg-black px-5 py-4 text-center text-[10px] font-bold uppercase tracking-widest text-white"
            >
              View official receipt
            </Link>
          ) : (
            <p className="border border-black/15 p-4 text-[10px] uppercase leading-5 text-black/45">
              Official receipt available after verified payment or COD collection.
            </p>
          )}
        </aside>
      </div>
    </main>
  )
}
