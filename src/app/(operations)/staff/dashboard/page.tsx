import { requirePayloadAdmin } from '@/lib/admin-auth'
import { StaffShell } from '@/components/staff-shell'
import { PosTerminal } from '@/components/pos-terminal'
import type { StoreProduct } from '@/lib/store-types'

export default async function StaffDashboardPage() {
  const session = await requirePayloadAdmin(['staff'], '/staff/login')
  const products = await session.payload.find({
    collection: 'products',
    overrideAccess: false,
    user: session.user,
    where: { availability: { equals: 'active' } },
    pagination: false,
    depth: 1,
  })
  return (
    <StaffShell active="Point of Sale" name={session.user.name || 'Store Staff'}>
      <PosTerminal products={products.docs as unknown as StoreProduct[]} />
    </StaffShell>
  )
}
