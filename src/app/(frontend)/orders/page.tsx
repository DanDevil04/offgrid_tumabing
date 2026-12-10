import Link from 'next/link'
import { redirect } from 'next/navigation'
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'

export default async function OrdersPage() {
  const user = await appAuth.currentUser()
  if (!user) redirect('/login')
  const payload = await getPayloadClient()
  const { docs: orders } = await payload.find({
    collection: 'orders',
    overrideAccess: false,
    user,
    where: { customer: { equals: user.id } },
    sort: '-createdAt',
    limit: 100,
    depth: 1,
  })
  return (
    <main className="mx-auto min-h-[70vh] max-w-[1100px] px-5 py-12 md:px-8 md:py-16">
      <div className="border-b border-black pb-7">
        <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
          Customer portal / Order history
        </p>
        <h1 className="mt-3 text-5xl font-black uppercase tracking-[-.06em] md:text-7xl">
          My orders
        </h1>
      </div>
      {orders.length ? (
        <div className="border-t border-black">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.orderNumber}`}
              className="grid gap-4 border-b border-black/10 py-6 transition hover:bg-black/[.025] sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:px-3"
            >
              <div>
                <p className="text-sm font-bold">{order.orderNumber}</p>
                <p className="mt-1 text-xs text-black/45">
                  {new Date(order.createdAt).toLocaleDateString('en-PH', { dateStyle: 'medium' })}
                </p>
              </div>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">
                  Items
                </p>
                <p className="mt-1 text-xs">{order.items.length} line item(s)</p>
              </div>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">
                  Status
                </p>
                <p className="mt-1 text-xs font-bold uppercase">{order.status}</p>
              </div>
              <p className="text-sm font-bold">₱{order.total.toLocaleString('en-PH')}</p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8 border border-dashed border-black/20 p-12 text-center">
          <p className="text-sm font-bold uppercase">No orders yet</p>
          <p className="mt-2 text-xs text-black/45">Your order archive will appear here.</p>
          <Link
            href="/shop"
            className="mt-6 inline-block bg-black px-6 py-3 text-xs font-bold uppercase tracking-widest text-white"
          >
            Start shopping
          </Link>
        </div>
      )}
    </main>
  )
}
