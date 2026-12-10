import Link from 'next/link'
import { AdminPage, AdminStat } from '@/components/admin-page'
import { PaymentVerificationActions } from '@/components/payment-verification-actions'
import { requirePayloadAdmin } from '@/lib/admin-auth'

export default async function AdminPaymentsPage() {
  const session = await requirePayloadAdmin(['admin', 'manager'])
  const payments = await session.payload.find({
    collection: 'orders',
    overrideAccess: false,
    user: session.user,
    depth: 1,
    limit: 100,
    sort: '-createdAt',
    where: {
      and: [
        { paymentMethod: { in: ['gcash', 'maya'] } },
        { paymentStatus: { in: ['pending', 'for-verification', 'failed'] } },
      ],
    },
  })
  const ready = payments.docs.filter(
    (order) =>
      order.paymentStatus === 'for-verification' &&
      order.paymentReference &&
      order.paymentProofUpload,
  )

  return (
    <AdminPage
      active="Payment Verification"
      eyebrow="Manual payment control"
      title="Payment verification"
      description="Review customer-submitted references and private proof. No payment becomes paid without an authorized verification."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminStat label="Awaiting review" value={String(ready.length)} />
        <AdminStat label="Pending proof" value={String(payments.docs.length - ready.length)} />
        <AdminStat
          label="Value awaiting review"
          value={`₱${ready.reduce((sum, order) => sum + order.total, 0).toLocaleString('en-PH')}`}
        />
      </div>
      <div className="mt-5 overflow-x-auto bg-white p-5">
        <table className="w-full min-w-[920px] text-left text-xs">
          <thead className="border-y border-black/10 text-[9px] uppercase tracking-widest text-black/40">
            <tr>
              <th className="py-3">Order</th>
              <th>Customer</th>
              <th>Method</th>
              <th>Reference</th>
              <th>Proof</th>
              <th>Total</th>
              <th>Review</th>
            </tr>
          </thead>
          <tbody>
            {payments.docs.map((order) => {
              const proof =
                typeof order.paymentProofUpload === 'object' ? order.paymentProofUpload : null
              return (
                <tr key={order.id} className="border-b border-black/10">
                  <td className="py-4 font-bold">{order.orderNumber}</td>
                  <td>
                    <span className="block font-bold">{order.customerName}</span>
                    <span className="text-[10px] text-black/40">{order.email}</span>
                  </td>
                  <td className="font-bold uppercase">{order.paymentMethod}</td>
                  <td>{order.paymentReference || 'Not submitted'}</td>
                  <td>
                    {proof?.url ? (
                      <a href={proof.url} target="_blank" className="font-bold underline">
                        Open private proof
                      </a>
                    ) : (
                      <span className="text-black/35">Missing</span>
                    )}
                  </td>
                  <td className="font-bold">₱{order.total.toLocaleString('en-PH')}</td>
                  <td>
                    {proof && order.paymentReference ? (
                      <PaymentVerificationActions orderId={String(order.id)} />
                    ) : (
                      <Link
                        href={`/admin/collections/orders/${order.id}`}
                        className="font-bold underline"
                      >
                        Open order
                      </Link>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!payments.docs.length && (
          <p className="py-12 text-center text-xs text-black/40">No manual payments pending.</p>
        )}
      </div>
    </AdminPage>
  )
}
