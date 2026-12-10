import Link from 'next/link'
import { AdminPage, AdminStat } from '@/components/admin-page'
import { requirePayloadAdmin } from '@/lib/admin-auth'

export default async function AdminStaffPage() {
  const session = await requirePayloadAdmin(['admin'])
  const staff = await session.payload.find({
    collection: 'admins',
    overrideAccess: false,
    user: session.user,
    limit: 100,
    sort: 'email',
    depth: 0,
  })
  return (
    <AdminPage
      active="Staff"
      eyebrow="Role-based access"
      title="Staff management"
      description="Administrators can invite staff and assign administrator, manager or store-staff roles."
      action={{ label: 'Add staff member', href: '/admin/collections/admins/create' }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminStat label="All staff" value={String(staff.totalDocs)} />
        <AdminStat
          label="Administrators"
          value={String(
            staff.docs.filter((person) => !person.role || person.role === 'admin').length,
          )}
        />
        <AdminStat
          label="Store staff"
          value={String(staff.docs.filter((person) => person.role === 'staff').length)}
        />
      </div>
      <div className="mt-5 bg-white p-5">
        <div className="border-t border-black">
          {staff.docs.map((person) => (
            <div
              key={person.id}
              className="grid gap-3 border-b border-black/10 py-4 text-xs sm:grid-cols-[1fr_1fr_auto]"
            >
              <div>
                <p className="font-bold">{person.name || 'OFFGRID Staff'}</p>
                <p className="mt-1 text-black/45">{person.email}</p>
              </div>
              <p className="font-bold uppercase">{person.role || 'admin'}</p>
              <Link href={`/admin/collections/admins/${person.id}`} className="font-bold underline">
                Manage
              </Link>
            </div>
          ))}
        </div>
      </div>
    </AdminPage>
  )
}
