import { notFound } from 'next/navigation'
import { PrintReceiptButton } from '@/components/print-receipt-button'
import { canIssueReceipt, getOrderForViewer } from '@/lib/order-view'

export default async function OnlineReceiptPage({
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
  if (!order || !canIssueReceipt(order)) notFound()

  return (
    <main className="min-h-screen bg-[#f1f1ed] px-4 py-10 text-black">
      <article className="mx-auto max-w-md bg-white p-8 shadow-sm print:shadow-none">
        <header className="border-b border-black pb-6 text-center">
          <p className="text-3xl font-black tracking-[-.08em]">OFFGRID</p>
          <p className="mt-2 text-[9px] font-bold uppercase tracking-[.25em] text-black/45">
            Official payment receipt
          </p>
        </header>
        <dl className="grid grid-cols-2 gap-y-2 border-b border-black/10 py-5 text-[10px]">
          <dt className="uppercase text-black/45">Receipt</dt>
          <dd className="text-right font-bold">{order.orderNumber}</dd>
          <dt className="uppercase text-black/45">Issued</dt>
          <dd className="text-right">
            {new Date(order.receiptIssuedAt ?? order.updatedAt).toLocaleString('en-PH', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </dd>
          <dt className="uppercase text-black/45">Customer</dt>
          <dd className="text-right font-bold">{order.customerName}</dd>
          <dt className="uppercase text-black/45">Payment</dt>
          <dd className="text-right font-bold uppercase">{order.paymentMethod}</dd>
          {order.paymentReference && (
            <>
              <dt className="uppercase text-black/45">Reference</dt>
              <dd className="text-right font-bold">{order.paymentReference}</dd>
            </>
          )}
        </dl>
        <div className="py-5">
          {(order.items ?? []).map((item) => (
            <div key={item.id} className="flex justify-between gap-5 py-2 text-xs">
              <div>
                <p className="font-bold uppercase">{item.name}</p>
                <p className="mt-1 text-[9px] text-black/45">
                  {item.size} / {item.color} × {item.quantity}
                </p>
              </div>
              <p className="font-bold">
                ₱{(item.unitPrice * item.quantity).toLocaleString('en-PH')}
              </p>
            </div>
          ))}
        </div>
        <div className="space-y-2 border-t border-black pt-5 text-xs">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₱{order.subtotal.toLocaleString('en-PH')}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>₱{order.shipping.toLocaleString('en-PH')}</span>
          </div>
          <div className="flex justify-between text-lg font-black">
            <span>Total paid</span>
            <span>₱{order.total.toLocaleString('en-PH')}</span>
          </div>
        </div>
        <footer className="mt-8 border-t border-black/10 pt-5 text-center text-[9px] uppercase tracking-widest text-black/40">
          Payment status: {order.paymentStatus}.
        </footer>
      </article>
      <PrintReceiptButton />
    </main>
  )
}
