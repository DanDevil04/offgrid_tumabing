import { requirePayloadAdmin } from '@/lib/admin-auth'
import { StaffShell } from '@/components/staff-shell'

export default async function StaffInventoryPage() {
  const session = await requirePayloadAdmin(['staff'], '/staff/login')
  const products = await session.payload.find({
    collection: 'products', overrideAccess: false, user: session.user,
    where: { availability: { equals: 'active' } }, pagination: false, depth: 0, sort: 'name',
  })
  return (
    <StaffShell active="Store inventory" name={session.user.name || 'Store Staff'}>
      <main className="p-5 md:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-black/50">Physical store / Read only</p>
        <h1 className="mt-2 text-4xl font-black uppercase tracking-tight">Store inventory.</h1>
        <p className="mt-3 text-sm text-black/60">Current stock by product and variant. Contact an administrator for adjustments.</p>
        <div className="mt-8 overflow-x-auto bg-white p-5">
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead className="border-b border-black text-xs uppercase"><tr><th className="py-3">Product / SKU</th><th>Size</th><th>Color</th><th className="text-right">Store stock</th></tr></thead>
            <tbody>{products.docs.flatMap(product => (product.variants ?? []).map((variant, i) => <tr key={product.id + '-' + i} className="border-b border-black/10"><td className="py-3"><strong>{product.name}</strong><p className="text-xs text-black/50">{product.sku}</p></td><td>{variant.size}</td><td>{variant.color}</td><td className="text-right font-bold">{variant.storeStock}</td></tr>))}</tbody>
          </table>
          {!products.docs.length && <p className="py-8 text-center text-sm text-black/60">No active products.</p>}
        </div>
      </main>
    </StaffShell>
  )
}
