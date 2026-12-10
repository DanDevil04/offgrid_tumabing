import Link from 'next/link'
import { AdminPage } from '@/components/admin-page'
import { requirePayloadAdmin } from '@/lib/admin-auth'

export default async function AdminOrdersPage() {
  const session = await requirePayloadAdmin()
  const orders = await session.payload.find({
    collection: 'orders',
    overrideAccess: false,
    user: session.user,
    limit: 100,
    sort: '-createdAt',
    depth: 0,
  })
  return (
    <AdminPage
      active="Orders"
      eyebrow="Order workflow"
      title="Order management"
      description="Confirm, process, ship, complete or cancel customer and physical-store orders."
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {['pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled'].map(
          (status) => (
            <div key={status} className="bg-white p-4">
              <p className="text-[8px] font-bold uppercase tracking-wider text-black/40">
                {status}
              </p>
              <p className="mt-3 text-2xl font-black">
                {orders.docs.filter((order) => order.status === status).length}
              </p>
            </div>
          ),
        )}
      </div>
      <div className="mt-5 overflow-x-auto bg-white p-5">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="border-y border-black/10 text-[9px] uppercase tracking-widest text-black/40">
            <tr>
              <th className="py-3">Order</th>
              <th>Customer</th>
              <th>Channel</th>
              <th>Status</th>
              <th>Payment</th>
              <th>COD</th>
              <th>Total</th>
              <th className="text-right">Details</th>
            </tr>
          </thead>
          <tbody>
            {orders.docs.map((order) => (
              <tr key={order.id} className="border-b border-black/10">
                <td className="py-4 font-bold">{order.orderNumber}</td>
                <td>{order.customerName}</td>
                <td className="capitalize">{order.channel.replace('-', ' ')}</td>
                <td className="font-bold uppercase">{order.status}</td>
                <td>
                  <span className="font-bold uppercase">{order.paymentMethod}</span>
                  <span className="ml-2 text-[9px] uppercase text-black/40">
                    {order.paymentStatus ?? 'pending'}
                  </span>
                </td>
                <td className="uppercase">
                  {order.paymentMethod === 'cod' ? (order.codStatus ?? 'pending') : '—'}
                </td>
                <td>₱{order.total.toLocaleString('en-PH')}</td>
                <td className="text-right">
                  <Link
                    href={`/admin/collections/orders/${order.id}`}
                    className="font-bold underline"
                  >
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminPage>
  )
}
