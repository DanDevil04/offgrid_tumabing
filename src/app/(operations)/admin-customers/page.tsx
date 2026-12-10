import Link from 'next/link'
import { AdminPage, AdminStat } from '@/components/admin-page'
import { requirePayloadAdmin } from '@/lib/admin-auth'

export default async function AdminCustomersPage() {
  const session = await requirePayloadAdmin(['admin', 'manager'])
  const customers = await session.payload.find({
    collection: 'users',
    overrideAccess: false,
    user: session.user,
    limit: 100,
    sort: '-createdAt',
    depth: 0,
  })
  const orders = await session.payload.find({
    collection: 'orders',
    overrideAccess: false,
    user: session.user,
    limit: 100,
    depth: 0,
  })
  return (
    <AdminPage
      active="Customers"
      eyebrow="Customer records"
      title="Customer management"
      description="Review registered customer profiles and their connected order history."
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <AdminStat label="Registered customers" value={String(customers.totalDocs)} />
        <AdminStat
          label="Online orders"
          value={String(orders.docs.filter((order) => order.channel === 'online').length)}
        />
      </div>
      <div className="mt-5 overflow-x-auto bg-white p-5">
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead className="border-y border-black/10 text-[9px] uppercase tracking-widest text-black/40">
            <tr>
              <th className="py-3">Customer</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Joined</th>
              <th className="text-right">Profile</th>
            </tr>
          </thead>
          <tbody>
            {customers.docs.map((customer) => (
              <tr key={customer.id} className="border-b border-black/10">
                <td className="py-4 font-bold">{customer.name}</td>
                <td>{customer.email}</td>
                <td>{customer.phone || '—'}</td>
                <td>{new Date(customer.createdAt).toLocaleDateString('en-PH')}</td>
                <td className="text-right">
                  <Link
                    href={`/admin/collections/users/${customer.id}`}
                    className="font-bold underline"
                  >
                    View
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
