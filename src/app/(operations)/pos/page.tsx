import { redirect } from 'next/navigation'
import { AdminShell } from '@/components/admin-shell'
import { PosTerminal } from '@/components/pos-terminal'
import { requirePayloadAdmin } from '@/lib/admin-auth'
import type { StoreProduct } from '@/lib/store-types'

export default async function PosPage() {
  const session = await requirePayloadAdmin(['admin', 'manager', 'staff'])
  if (session.role === 'staff') redirect('/staff/dashboard')
  const products = await session.payload.find({
    collection: 'products',
    overrideAccess: false,
    user: session.user,
    where: { availability: { equals: 'active' } },
    limit: 100,
    depth: 1,
  })
  return (
    <AdminShell active="Point of Sale">
      <PosTerminal products={products.docs as unknown as StoreProduct[]} />
    </AdminShell>
  )
}
