import { AdminPage, AdminStat } from '@/components/admin-page'
import { requirePayloadAdmin } from '@/lib/admin-auth'

export default async function InventoryReportsPage() {
  const session = await requirePayloadAdmin(['admin', 'manager'])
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
      product: product.name,
      sku: product.sku,
      ...variant,
      total: variant.onlineStock + variant.storeStock,
    })),
  )
  const low = rows.filter((row) => row.total < 5).sort((a, b) => a.total - b.total)
  return (
    <AdminPage
      active="Inventory Reports"
      eyebrow="Stock analytics"
      title="Inventory reports"
      description="Channel totals, variant coverage and low-stock exceptions for purchasing decisions."
    >
      <div className="grid gap-3 sm:grid-cols-4">
        <AdminStat label="Products" value={String(products.totalDocs)} />
        <AdminStat label="Variants" value={String(rows.length)} />
        <AdminStat
          label="Total units"
          value={rows.reduce((sum, row) => sum + row.total, 0).toLocaleString()}
        />
        <AdminStat label="Low stock" value={String(low.length)} />
      </div>
      <section className="mt-5 bg-white p-6">
        <h2 className="text-lg font-black uppercase">Low-stock report</h2>
        {low.length ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-xs">
              <thead className="border-y border-black/10 text-[9px] uppercase tracking-widest text-black/40">
                <tr>
                  <th className="py-3">Product</th>
                  <th>Variant</th>
                  <th>Online</th>
                  <th>Store</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {low.map((row) => (
                  <tr key={`${row.sku}-${row.id}`} className="border-b border-black/10">
                    <td className="py-4 font-bold">{row.product}</td>
                    <td>
                      {row.color} / {row.size}
                    </td>
                    <td>{row.onlineStock}</td>
                    <td>{row.storeStock}</td>
                    <td className="font-bold text-red-700">{row.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-12 text-center text-xs text-black/40">
            No variants are below the low-stock threshold.
          </p>
        )}
      </section>
    </AdminPage>
  )
}
