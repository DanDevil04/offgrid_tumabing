import Link from 'next/link'
import { AdminShell } from '@/components/admin-shell'
import { requirePayloadAdmin } from '@/lib/admin-auth'
import { getSalesDate, isDemoOrder, isRevenueOrder } from '@/lib/sales-analytics'

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const { year } = await searchParams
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
  const demoHistory = orders.docs.filter(isDemoOrder)
  const monthFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit' })
  const monthKey = (order: Parameters<typeof getSalesDate>[0]) => {
    const parts = monthFormatter.formatToParts(getSalesDate(order))
    return parts.find((part) => part.type === 'year')?.value + '-' + parts.find((part) => part.type === 'month')?.value
  }
  const years = [...new Set(demoHistory.map((order) => monthKey(order).slice(0, 4)))].sort()
  const selectedYear = year && years.includes(year) ? year : ''
  const selectedHistory = demoHistory.filter((order) => !selectedYear || monthKey(order).startsWith(selectedYear))
  const periods = selectedYear
    ? Array.from({ length: 12 }, (_, i) => selectedYear + '-' + String(i + 1).padStart(2, '0'))
    : years
  const historyChart = periods.map((period) => {
    const rows = selectedHistory.filter((order) => monthKey(order).startsWith(period))
    return { period, count: rows.length, revenue: rows.filter(isRevenueOrder).reduce((sum, order) => sum + order.total, 0) }
  })
  const maxHistory = Math.max(1, ...historyChart.map((row) => row.count))
  const maxRevenue = Math.max(1, ...historyChart.map((row) => row.revenue))
  const selectedPaid = selectedHistory.filter(isRevenueOrder)
  const selectedRevenue = selectedPaid.reduce((sum, order) => sum + order.total, 0)
  const breakdown = (field: 'channel' | 'paymentMethod') =>
    [...new Set(selectedHistory.map((order) => order[field]))].map((value) => ({
      value, count: selectedHistory.filter((order) => order[field] === value).length,
    })).sort((a, b) => b.count - a.count)
  const best = new Map<string, number>()
  selectedPaid.forEach((order) => order.items.forEach((item) => best.set(item.name, (best.get(item.name) ?? 0) + item.quantity)))
  const bestProducts = [...best.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  const paidOrders = orders.docs.filter(isRevenueOrder)
  const realOrders = paidOrders.filter((order) => !isDemoOrder(order))
  const demoOrders = paidOrders.filter(isDemoOrder)
  const realSales = realOrders.reduce((sum, order) => sum + order.total, 0)
  const demoSales = demoOrders.reduce((sum, order) => sum + order.total, 0)
  const lowStock = products.docs.filter((product) =>
    (product.variants ?? []).some((variant) => variant.onlineStock + variant.storeStock < 5),
  )
  const onlineRevenue = realOrders
    .filter((order) => order.channel === 'online')
    .reduce((sum, order) => sum + order.total, 0)
  const storeRevenue = realOrders
    .filter((order) => order.channel === 'physical-store')
    .reduce((sum, order) => sum + order.total, 0)
  const pendingPayments = orders.docs.filter(
    (order) => !isDemoOrder(order) && order.paymentStatus === 'for-verification',
  ).length
  const pendingCOD = orders.docs.filter(
    (order) => !isDemoOrder(order) && order.paymentMethod === 'cod' && order.codStatus !== 'collected',
  ).length
  const recentOrders = [...orders.docs].sort(
    (a, b) => getSalesDate(b).getTime() - getSalesDate(a).getTime(),
  )
  const metrics = [
    ['Live revenue', `₱${realSales.toLocaleString('en-PH')}`, 'Paid live orders'],
    ['Historical revenue', `₱${demoSales.toLocaleString('en-PH')}`, 'Academic scenario · 2023–2025'],
    ['Online', `₱${onlineRevenue.toLocaleString('en-PH')}`, 'Live orders only'],
    ['In-store', `₱${storeRevenue.toLocaleString('en-PH')}`, 'Live orders only'],
    ['Live sales', String(realOrders.length), 'Revenue transactions'],
    ['Historical sales', String(demoOrders.length), 'Academic scenario'],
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
      <main className="og-admin-main p-5 md:p-8">
        <header className="flex flex-col justify-between gap-5 border-b border-black/10 pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.25em] text-black/40">
              Business overview
            </p>
            <h1 className="mt-2 text-4xl font-black uppercase tracking-[-.055em]">Business overview.</h1>
            <p className="mt-3 text-sm text-black/60">Sales, inventory and store operations in one workspace.</p>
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
        <section className="grid gap-4 py-7 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map(([label, value, note]) => (
            <div key={label} className="og-kpi bg-white p-5">
              <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">
                {label}
              </p>
              <p className="mt-4 text-3xl font-black tracking-[-.04em] tabular-nums break-words">{value}</p>
              <p className="mt-2 text-[10px] text-black/40">{note}</p>
            </div>
          ))}
        </section>
        <section className="mb-5 bg-white p-5 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black uppercase">Historical transactions</h2>
              <p className="mt-1 text-xs text-black/60">Academic scenario · simulated historical transactions, not actual receipts · Philippine time</p>
            </div>
            <nav aria-label="Historical year" className="flex flex-wrap gap-2">
              {['', ...years].map((value) => (
                <Link key={value || 'all'} href={value ? '/admin-dashboard?year=' + value : '/admin-dashboard'}
                  aria-current={selectedYear === value ? 'page' : undefined}
                  className={'px-4 py-2 text-xs font-bold ' + (selectedYear === value ? 'bg-black text-white' : 'border border-black/20')}>
                  {value || 'All years'}
                </Link>
              ))}
            </nav>
          </div>
          <div className="my-6 grid gap-4 sm:grid-cols-3">
            <div><p className="text-xs text-black/60">Total transactions</p><p className="text-3xl font-black">{selectedHistory.length.toLocaleString('en-PH')}</p></div>
            <div><p className="text-xs text-black/60">Paid transactions</p><p className="text-3xl font-black">{selectedPaid.length.toLocaleString('en-PH')}</p></div>
            <div><p className="text-xs text-black/60">Paid revenue</p><p className="text-3xl font-black">₱{selectedRevenue.toLocaleString('en-PH')}</p></div>
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            {([{ title: 'Transaction volume', field: 'count', max: maxHistory }, { title: 'Paid revenue', field: 'revenue', max: maxRevenue }] as const).map((graph) => (
              <div key={graph.field} className="overflow-x-auto">
                <h3 className="text-xs font-black uppercase">{graph.title}</h3>
                <div className="mt-3 flex h-56 min-w-[420px] items-end gap-2 border-b border-black/10">
                  {historyChart.map((row) => (
                    <div key={row.period} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-[10px] font-bold" title={row[graph.field].toLocaleString('en-PH')}>{graph.field === 'count' ? row.count : '₱' + new Intl.NumberFormat('en-PH', { notation: 'compact', maximumFractionDigits: 1 }).format(row.revenue)}</span>
                      <div className="og-chart-bar w-3/4 bg-black" style={{ height: (row[graph.field] / graph.max * 78) + '%' }} />
                      <span className="text-[10px]">{selectedYear ? row.period.slice(5) : row.period}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {!historyChart.length && <p className="py-4 text-sm">No historical transactions yet.</p>}
          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            {([{ title: 'Sales channels', rows: breakdown('channel') }, { title: 'Payment methods', rows: breakdown('paymentMethod') }]).map((group) => (
              <div key={group.title}>
                <h3 className="mb-3 text-xs font-black uppercase">{group.title}</h3>
                {group.rows.map((row) => (
                  <div key={row.value} className="mb-3">
                    <div className="flex justify-between text-xs"><span>{row.value}</span><strong>{row.count}</strong></div>
                    <div className="mt-1 h-2 bg-black/10"><div className="og-chart-bar h-full bg-black" style={{ width: (row.count / Math.max(1, selectedHistory.length) * 100) + '%' }} /></div>
                  </div>
                ))}
              </div>
            ))}
            <div><h3 className="mb-3 text-xs font-black uppercase">Best sellers · paid units</h3>
              {bestProducts.map(([name, quantity]) => <div key={name} className="flex justify-between gap-3 border-b border-black/10 py-2 text-xs"><span>{name}</span><strong>{quantity}</strong></div>)}
            </div>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr className="border-b border-black/10"><th className="py-2">Period</th><th>Transactions</th><th className="text-right">Paid revenue</th></tr></thead>
              <tbody>{historyChart.map((row) => <tr key={row.period} className="border-b border-black/10"><td className="py-2">{row.period}</td><td>{row.count}</td><td className="text-right">₱{row.revenue.toLocaleString('en-PH')}</td></tr>)}</tbody>
            </table>
          </div>
          <Link href="/admin-transactions?source=demo" className="mt-5 inline-block border border-black px-4 py-2 text-xs font-bold uppercase">View historical transactions</Link>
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
                  <span className="h-2 w-2 bg-black" /> Live
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 bg-[#bbb9ae]" /> Academic
                </span>
              </div>
            </div>
            <div className="mt-8 flex h-56 items-end gap-3 border-b border-black/10">
              {chart.map((item) => (
                <div key={item.day} className="flex h-full flex-1 flex-col justify-end gap-2">
                  <div className="flex h-full items-end justify-center gap-1">
                    <div
                      className="og-chart-bar w-1/2 bg-black"
                      style={{ height: `${item.real ? Math.max(3, (item.real / chartMax) * 100) : 0}%` }}
                      title={`Live: ₱${item.real.toLocaleString('en-PH')}`}
                    />
                    <div
                      className="og-chart-bar w-1/2 bg-[#bbb9ae]"
                      style={{ height: `${item.demo ? Math.max(3, (item.demo / chartMax) * 100) : 0}%` }}
                      title={`Academic: ₱${item.demo.toLocaleString('en-PH')}`}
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
                          Academic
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
