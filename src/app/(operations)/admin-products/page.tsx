import Link from 'next/link'
import { BulkProductImport } from '@/components/bulk-product-import'
import { AdminPage, AdminStat } from '@/components/admin-page'
import { requirePayloadAdmin } from '@/lib/admin-auth'

export default async function AdminProductsPage() {
  const session = await requirePayloadAdmin(['admin', 'manager'])
  const products = await session.payload.find({
    collection: 'products',
    overrideAccess: false,
    user: session.user,
    limit: 100,
    sort: '-updatedAt',
    depth: 1,
  })
  const active = products.docs.filter((product) => product.availability === 'active').length
  const soldOut = products.docs.filter((product) => product.availability === 'sold-out').length
  return (
    <AdminPage
      active="Products"
      eyebrow="Catalog operations"
      title="Product management"
      description="Add, edit and organize the same catalog customers see in the OFFGRID shop."
      action={{ label: 'Add product', href: '/admin/collections/products/create' }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminStat label="Total products" value={String(products.totalDocs)} />
        <AdminStat label="Active" value={String(active)} />
        <AdminStat label="Sold out" value={String(soldOut)} />
      </div>
      <BulkProductImport />
      <div className="mt-5 overflow-x-auto bg-white p-5">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-y border-black/10 text-[9px] uppercase tracking-widest text-black/40">
            <tr>
              <th className="py-3">Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Price</th>
              <th>Availability</th>
              <th className="text-right">Manage</th>
            </tr>
          </thead>
          <tbody>
            {products.docs.map((product) => (
              <tr key={product.id} className="border-b border-black/10">
                <td className="py-4 font-bold">{product.name}</td>
                <td>{product.sku}</td>
                <td>
                  {typeof product.category === 'object' ? product.category.name : 'Unassigned'}
                </td>
                <td>₱{product.price.toLocaleString('en-PH')}</td>
                <td className="uppercase">{product.availability}</td>
                <td className="text-right">
                  <Link
                    href={`/admin/collections/products/${product.id}`}
                    className="font-bold underline"
                  >
                    Edit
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
