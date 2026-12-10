import { AdminPage, AdminStat } from '@/components/admin-page'
import { requirePayloadAdmin } from '@/lib/admin-auth'
import { getSalesDate, isDemoOrder, isRevenueOrder } from '@/lib/sales-analytics'

export default async function SalesReportsPage() {
  const session = await requirePayloadAdmin(['admin', 'manager'])
  const orders = await session.payload.find({
    collection: 'orders',
    overrideAccess: false,
    user: session.user,
    pagination: false,
    sort: '-createdAt',
    depth: 0,
  })
  const valid = orders.docs.filter(isRevenueOrder)
  const real = valid.filter((order) => !isDemoOrder(order))
  const demo = valid.filter(isDemoOrder)
  const now = Date.now()
  const day = 24 * 60 * 60 * 1000
  const revenueSince = (ordersToTotal: typeof valid, days: number) =>
    ordersToTotal
      .filter((order) => now - getSalesDate(order).getTime() <= days * day)
      .reduce((sum, order) => sum + order.total, 0)
  const bestSellers = (ordersToTotal: typeof valid) => {
    const itemSales = new Map<string, { name: string; quantity: number; revenue: number }>()
    ordersToTotal.forEach((order) =>
      order.items.forEach((item) => {
        const current = itemSales.get(item.name) ?? { name: item.name, quantity: 0, revenue: 0 }
        current.quantity += item.quantity
        current.revenue += item.quantity * item.unitPrice
        itemSales.set(item.name, current)
      }),
    )
    return [...itemSales.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 10)
  }
  const groups = [
    { label: 'Real', note: 'Verified actual transactions', orders: real, best: bestSellers(real) },
    { label: 'Demo', note: 'Sample transactions only', orders: demo, best: bestSellers(demo) },
  ]
  return (
    <AdminPage
      active="Sales Reports"
      eyebrow="Performance analytics"
      title="Sales reports"
      description="Paid and collected revenue across both channels, with real and demo performance separated."
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.flatMap((group) =>
          [1, 7, 30].map((days) => (
            <AdminStat
              key={`${group.label}-${days}`}
              label={`${group.label} · ${days === 1 ? 'Today' : `Last ${days} days`}`}
              value={`₱${revenueSince(group.orders, days).toLocaleString('en-PH')}`}
            />
          )),
        )}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {groups.map((group) => (
          <section key={group.label} className="bg-white p-6">
            <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">
              {group.note}
            </p>
            <h2 className="mt-2 text-lg font-black uppercase">{group.label} best sellers</h2>
            {group.best.length ? (
              <div className="mt-5 border-t border-black">
                {group.best.map((item, index) => (
                  <div
                    key={item.name}
                    className="grid grid-cols-[32px_1fr_auto] gap-3 border-b border-black/10 py-4 text-xs"
                  >
                    <span className="text-black/35">{String(index + 1).padStart(2, '0')}</span>
                    <span className="font-bold uppercase">{item.name}</span>
                    <span className="text-right">
                      {item.quantity} sold
                      <strong className="ml-3">₱{item.revenue.toLocaleString('en-PH')}</strong>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-12 text-center text-xs text-black/40">
                No {group.label.toLowerCase()} revenue transactions yet.
              </p>
            )}
          </section>
        ))}
      </div>
    </AdminPage>
  )
}
