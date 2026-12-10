import Link from 'next/link'
import { AdminShell } from '@/components/admin-shell'
import { requirePayloadAdmin } from '@/lib/admin-auth'
import { getSalesDate, isDemoOrder, isRevenueOrder } from '@/lib/sales-analytics'

export default async function AdminDashboardPage() {
  const session = await requirePayloadAdmin()
  const [products, orders, customers] = await Promise.all([
    session.payload.find({
      collection: 'products',
      overrideAccess: false,
      user: session.user,
      limit: 100,
      depth: 0,
    }),
    session.payload.find({
      collection: 'orders',
      overrideAccess: false,
      user: session.user,
      pagination: false,
      sort: '-createdAt',
      depth: 0,
    }),
    session.payload.count({
      collection: 'users',
      overrideAccess: false,
      user: session.user,
    }),
  ])
  const paidOrders = orders.docs.filter(isRevenueOrder)
  const realOrders = paidOrders.filter((order) => !isDemoOrder(order))
  const demoOrders = paidOrders.filter(isDemoOrder)
  const realSales = realOrders.reduce((sum, order) => sum + order.total, 0)
  const demoSales = demoOrders.reduce((sum, order) => sum + order.total, 0)
  const lowStock = products.docs.filter((product) =>
    (product.variants ?? []).some((variant) => variant.onlineStock + variant.storeStock < 5),
  )
  const onlineRevenue = paidOrders
    .filter((order) => order.channel === 'online')
    .reduce((sum, order) => sum + order.total, 0)
  const storeRevenue = paidOrders
    .filter((order) => order.channel === 'physical-store')
    .reduce((sum, order) => sum + order.total, 0)
  const pendingPayments = orders.docs.filter(
    (order) => order.paymentStatus === 'for-verification',
  ).length
  const pendingCOD = orders.docs.filter(
    (order) => order.paymentMethod === 'cod' && order.codStatus !== 'collected',
  ).length
  const recentOrders = [...orders.docs].sort(
    (a, b) => getSalesDate(b).getTime() - getSalesDate(a).getTime(),
  )
  const metrics = [
    ['Real revenue', `₱${realSales.toLocaleString('en-PH')}`, 'Verified actual sales'],
    ['Demo revenue', `₱${demoSales.toLocaleString('en-PH')}`, 'Sample data only'],
    ['Online', `₱${onlineRevenue.toLocaleString('en-PH')}`, 'Real + demo'],
    ['In-store', `₱${storeRevenue.toLocaleString('en-PH')}`, 'Real + demo'],
    ['Real sales', String(realOrders.length), 'Revenue transactions'],
    ['Demo sales', String(demoOrders.length), 'Clearly tagged samples'],
    ['Low stock', String(lowStock.length), 'Needs attention'],
    ['Payment queue', String(pendingPayments), 'Awaiting verification'],
    ['COD open', String(pendingCOD), 'Awaiting collection'],
  ]
  const chart = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - (6 - index))
    const next = new Date(date)
    next.setDate(next.getDate() + 1)
    const forDate = paidOrders
      .filter((order) => {
        const salesDate = getSalesDate(order)
        return salesDate >= date && salesDate < next
      })
    return {
      day: date.toLocaleDateString('en-PH', { weekday: 'short' }),
      real: forDate
        .filter((order) => !isDemoOrder(order))
        .reduce((sum, order) => sum + order.total, 0),
      demo: forDate
        .filter(isDemoOrder)
        .reduce((sum, order) => sum + order.total, 0),
    }
  })
  const chartMax = Math.max(...chart.flatMap((item) => [item.real, item.demo]), 1)
  return (
    <AdminShell>
      <main className="p-5 md:p-8">
        <header className="flex flex-col justify-between gap-5 border-b border-black/10 pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.25em] text-black/40">
              Business overview
            </p>
            <h1 className="mt-2 text-4xl font-black uppercase tracking-[-.055em]">Good morning.</h1>
          </div>
          <div className="flex gap-2">
            <Link
              href="/pos"
              className="bg-black px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-white"
            >
              New POS sale
            </Link>
            <Link
              href="/admin/collections/products/create"
              className="border border-black px-5 py-3 text-[10px] font-bold uppercase tracking-widest"
            >
              Add product
            </Link>
          </div>
        </header>
        <section className="grid gap-3 py-7 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-9">
          {metrics.map(([label, value, note]) => (
            <div key={label} className="bg-white p-5">
              <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">
                {label}
              </p>
              <p className="mt-4 text-3xl font-black tracking-[-.04em]">{value}</p>
              <p className="mt-2 text-[10px] text-black/40">{note}</p>
            </div>
          ))}
        </section>
        <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
          <section className="bg-white p-5 md:p-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black uppercase">Sales overview</h2>
                <p className="mt-1 text-[10px] text-black/40">Last 7 days · paid and collected only</p>
              </div>
              <div className="flex gap-4 text-[9px] font-bold uppercase tracking-widest">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 bg-black" /> Real
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 bg-[#bbb9ae]" /> Demo
                </span>
              </div>
            </div>
            <div className="mt-8 flex h-56 items-end gap-3 border-b border-black/10">
              {chart.map((item) => (
                <div key={item.day} className="flex h-full flex-1 flex-col justify-end gap-2">
                  <div className="flex h-full items-end justify-center gap-1">
                    <div
                      className="w-1/2 bg-black transition-all"
                      style={{ height: `${item.real ? Math.max(3, (item.real / chartMax) * 100) : 0}%` }}
                      title={`Real: ₱${item.real.toLocaleString('en-PH')}`}
                    />
                    <div
                      className="w-1/2 bg-[#bbb9ae] transition-all"
                      style={{ height: `${item.demo ? Math.max(3, (item.demo / chartMax) * 100) : 0}%` }}
                      title={`Demo: ₱${item.demo.toLocaleString('en-PH')}`}
                    />
                  </div>
                  <span className="text-center text-[9px] font-bold text-black/40">{item.day}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="bg-[#181818] p-5 text-white md:p-7">
            <div className="flex justify-between">
              <div>
                <h2 className="text-lg font-black uppercase">Inventory pulse</h2>
                <p className="mt-1 text-[10px] text-white/35">Online + physical store</p>
              </div>
              <span className="h-fit bg-white/10 px-2 py-1 text-[9px]">{lowStock.length} LOW</span>
            </div>
            <div className="mt-6 space-y-5">
              {lowStock.slice(0, 4).map((product) => {
                const total = (product.variants ?? []).reduce(
                  (sum, variant) => sum + variant.onlineStock + variant.storeStock,
                  0,
                )
                return (
                  <div key={product.id}>
                    <div className="flex justify-between text-xs">
                      <span className="font-bold">{product.name}</span>
                      <span className="text-white/40">{total} units</span>
                    </div>
                    <div className="mt-2 h-1 bg-white/10">
                      <div
                        className="h-full bg-white"
                        style={{ width: `${Math.min(100, total * 5)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
              {!lowStock.length && (
                <p className="py-12 text-center text-xs text-white/35">
                  All products are well stocked.
                </p>
              )}
            </div>
            <Link
              href="/admin/collections/products"
              className="mt-7 block border border-white/20 py-3 text-center text-[10px] font-bold uppercase tracking-widest"
            >
              Manage inventory
            </Link>
          </section>
        </div>
        <section className="mt-5 bg-white p-5 md:p-7">
          <div className="flex justify-between">
            <div>
              <h2 className="text-lg font-black uppercase">Recent transactions</h2>
              <p className="mt-1 text-[10px] text-black/40">
                {customers.totalDocs} registered customers
              </p>
            </div>
            <Link
              href="/admin/collections/orders"
              className="text-[10px] font-bold uppercase tracking-widest"
            >
              View all
            </Link>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-xs">
              <thead className="border-y border-black/10 text-[9px] uppercase tracking-widest text-black/40">
                <tr>
                  <th className="py-3">Order</th>
                  <th>Customer</th>
                  <th>Channel</th>
                  <th>Status</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.slice(0, 6).map((order) => (
                  <tr key={order.id} className="border-b border-black/10">
                    <td className="py-4 font-bold">
                      {order.orderNumber}
                      {isDemoOrder(order) && (
                        <span className="ml-2 bg-[#e8e6dc] px-2 py-1 text-[8px] uppercase tracking-widest">
                          Demo
                        </span>
                      )}
                    </td>
                    <td>{order.customerName}</td>
                    <td className="capitalize">{order.channel.replace('-', ' ')}</td>
                    <td>
                      <span className="bg-[#ededE8] px-2 py-1 text-[9px] font-bold uppercase">
                        {order.status}
                      </span>
                    </td>
                    <td className="text-right font-bold">₱{order.total.toLocaleString('en-PH')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!orders.docs.length && (
              <p className="py-12 text-center text-xs text-black/40">No transactions yet.</p>
            )}
          </div>
        </section>
      </main>
    </AdminShell>
  )
}
