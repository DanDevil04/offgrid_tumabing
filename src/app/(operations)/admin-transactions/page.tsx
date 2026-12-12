import Link from 'next/link'
import { AdminPage, AdminStat } from '@/components/admin-page'
import { requirePayloadAdmin } from '@/lib/admin-auth'
import { canIssueReceipt } from '@/lib/order-view'
import { getSalesDate, isDemoOrder } from '@/lib/sales-analytics'

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ source?: string }>
}) {
  const { source } = await searchParams
  const selectedSource = source === 'demo' || source === 'real' ? source : 'all'
  const session = await requirePayloadAdmin()
  const transactions = await session.payload.find({
    collection: 'orders',
    overrideAccess: false,
    user: session.user,
    pagination: false,
    sort: '-createdAt',
    depth: 0,
  })
  const visible = transactions.docs
    .filter((order) => {
      if (selectedSource === 'demo') return isDemoOrder(order)
      if (selectedSource === 'real') return !isDemoOrder(order)
      return true
    })
    .sort((a, b) => getSalesDate(b).getTime() - getSalesDate(a).getTime())
  const valid = visible.filter(
    (order) => order.status !== 'cancelled' && canIssueReceipt(order),
  )
  const online = valid.filter((order) => order.channel === 'online')
  const store = valid.filter((order) => order.channel === 'physical-store')
  return (
    <AdminPage
      active="Transactions"
      eyebrow="All sales channels"
      title="Sales transactions"
      description="Online and physical-store transaction history. Academic records are simulated; live records reflect system activity."
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          ['all', 'All'],
          ['real', 'Live transactions'],
          ['demo', 'Historical transactions'],
        ].map(([value, label]) => (
          <Link
            key={value}
            href={value === 'all' ? '/admin-transactions' : `/admin-transactions?source=${value}`}
            className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest ${
              selectedSource === value ? 'bg-black text-white' : 'border border-black/15 bg-white'
            }`}
          >
            {label}
          </Link>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminStat label="Paid transactions" value={String(valid.length)} />
        <AdminStat
          label={selectedSource === 'real' ? 'Live online revenue' : selectedSource === 'demo' ? 'Historical online revenue' : 'Combined online total'}
          value={`₱${online.reduce((sum, order) => sum + order.total, 0).toLocaleString('en-PH')}`}
        />
        <AdminStat
          label={selectedSource === 'real' ? 'Live store revenue' : selectedSource === 'demo' ? 'Historical store revenue' : 'Combined store total'}
          value={`₱${store.reduce((sum, order) => sum + order.total, 0).toLocaleString('en-PH')}`}
        />
      </div>
      <div className="mt-5 overflow-x-auto bg-white p-5">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="border-y border-black/10 text-[9px] uppercase tracking-widest text-black/40">
            <tr>
              <th className="py-3">Reference</th>
              <th>Date</th>
              <th>Channel</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Source</th>
              <th>Verification</th>
              <th>Total</th>
              <th className="text-right">Receipt</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((order) => (
              <tr key={order.id} className="border-b border-black/10">
                <td className="py-4 font-bold">{order.orderNumber}</td>
                <td>
                  {getSalesDate(order).toLocaleString('en-PH', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                    timeZone: 'Asia/Manila',
                  })}
                </td>
                <td className="capitalize">{order.channel.replace('-', ' ')}</td>
                <td className="uppercase">{order.paymentMethod}</td>
                <td className="uppercase">{order.status}</td>
                <td>
                  <span
                    className={`px-2 py-1 text-[9px] font-bold uppercase ${
                      isDemoOrder(order) ? 'bg-[#e8e6dc]' : 'bg-black text-white'
                    }`}
                  >
                    {isDemoOrder(order) ? 'Academic' : 'Live'}
                  </span>
                </td>
                <td className="uppercase">{order.paymentStatus ?? 'pending'}</td>
                <td className="font-bold">₱{order.total.toLocaleString('en-PH')}</td>
                <td className="text-right">
                  {isDemoOrder(order) ? (
                    <span className="text-black/50">Academic record</span>
                  ) : canIssueReceipt(order) ? (
                    <Link
                      href={
                        order.channel === 'physical-store'
                          ? `/pos/receipt/${order.orderNumber}`
                          : `/receipts/${order.orderNumber}`
                      }
                      className="font-bold underline"
                    >
                      Print
                    </Link>
                  ) : (
                    <Link
                      href={`/admin/collections/orders/${order.id}`}
                      className="font-bold underline"
                    >
                      Review
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminPage>
  )
}
