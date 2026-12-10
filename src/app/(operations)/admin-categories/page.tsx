import Link from 'next/link'
import { AdminPage } from '@/components/admin-page'
import { requirePayloadAdmin } from '@/lib/admin-auth'

export default async function AdminCategoriesPage() {
  const session = await requirePayloadAdmin(['admin', 'manager'])
  const categories = await session.payload.find({
    collection: 'categories',
    overrideAccess: false,
    user: session.user,
    limit: 100,
    sort: 'sortOrder',
    depth: 0,
  })
  const counts = await Promise.all(
    categories.docs.map((category) =>
      session.payload.count({
        collection: 'products',
        overrideAccess: false,
        user: session.user,
        where: { category: { equals: category.id } },
      }),
    ),
  )
  return (
    <AdminPage
      active="Categories"
      eyebrow="Catalog taxonomy"
      title="Category management"
      description="Managed categories flow directly into storefront filters and product assignments."
      action={{ label: 'Add category', href: '/admin/collections/categories/create' }}
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {categories.docs.map((category, index) => (
          <article key={category.id} className="bg-white p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">
                  {category.slug}
                </p>
                <h2 className="mt-2 text-xl font-black uppercase">{category.name}</h2>
              </div>
              <span className="bg-[#ecece7] px-2 py-1 text-[9px] font-bold">
                {counts[index].totalDocs} products
              </span>
            </div>
            <p className="mt-4 min-h-10 text-xs leading-5 text-black/45">
              {category.description || 'No category description yet.'}
            </p>
            <div className="mt-6 flex justify-between border-t border-black/10 pt-4 text-[10px] font-bold uppercase tracking-wider">
              <span>{category.active ? 'Active' : 'Hidden'}</span>
              <Link href={`/admin/collections/categories/${category.id}`} className="underline">
                Manage
              </Link>
            </div>
          </article>
        ))}
      </div>
    </AdminPage>
  )
}
