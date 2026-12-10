import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayloadClient } from '@/lib/payload'

export async function getPayloadAdmin() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return user?.collection === 'admins' ? { payload, user } : null
}

export async function requirePayloadAdmin(allowedRoles?: Array<'admin' | 'manager' | 'staff'>) {
  const session = await getPayloadAdmin()
  if (!session) redirect('/admin/login?redirect=/admin-dashboard')
  const role = (session.user as { role?: 'admin' | 'manager' | 'staff' }).role ?? 'admin'
  if (allowedRoles && !allowedRoles.includes(role)) redirect('/admin-dashboard')
  return { ...session, role }
}
