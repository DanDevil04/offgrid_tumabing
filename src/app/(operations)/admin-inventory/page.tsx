import Link from 'next/link'
import { AdminPage, AdminStat } from '@/components/admin-page'
import { requirePayloadAdmin } from '@/lib/admin-auth'

export default async function AdminInventoryPage() {
  const session = await requirePayloadAdmin()
  const products = await session.payload.find({
    collection: 'products',
    overrideAccess: false,
    user: session.user,
    limit: 100,
    sort: 'name',
    depth: 0,
  })
  const rows = products.docs.flatMap((product) =>
    (product.variants ?? []).map((variant) => ({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      ...variant,
      total: variant.onlineStock + variant.storeStock,
    })),
  )
  const online = rows.reduce((sum, row) => sum + row.onlineStock, 0)
  const store = rows.reduce((sum, row) => sum + row.storeStock, 0)
  const low = rows.filter((row) => row.total < 5)
  return (
    <AdminPage
      active="Inventory"
      eyebrow="Dual-channel stock"
      title="Inventory management"
      description="Monitor every size and color across the online shop and physical store."
      action={{
        label: 'Record adjustment',
        href: '/admin/collections/inventory-adjustments/create',
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminStat label="Online units" value={online.toLocaleString()} />
        <AdminStat label="Store units" value={store.toLocaleString()} />
        <AdminStat label="Low-stock variants" value={String(low.length)} />
      </div>
      <div className="mt-5 overflow-x-auto bg-white p-5">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="border-y border-black/10 text-[9px] uppercase tracking-widest text-black/40">
            <tr>
              <th className="py-3">Product</th>
              <th>Variant</th>
              <th>Online</th>
              <th>Store</th>
              <th>Total</th>
              <th className="text-right">Manage</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.productId}-${row.id}`} className="border-b border-black/10">
                <td className="py-4">
                  <span className="font-bold">{row.name}</span>
                  <span className="ml-2 text-black/35">{row.sku}</span>
                </td>
                <td>
                  {row.color} / {row.size}
                </td>
                <td>{row.onlineStock}</td>
                <td>{row.storeStock}</td>
                <td className={row.total < 5 ? 'font-bold text-red-700' : 'font-bold'}>
                  {row.total}
                </td>
                <td className="text-right">
                  <Link
                    href={`/admin/collections/products/${row.productId}`}
                    className="font-bold underline"
                  >
                    Update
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
