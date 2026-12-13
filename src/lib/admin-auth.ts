import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayloadClient } from '@/lib/payload'

export type OperationsRole = 'admin' | 'manager' | 'staff'

export async function getPayloadAdmin() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return user?.collection === 'admins' ? { payload, user } : null
}

export async function requirePayloadAdmin(
  allowedRoles: OperationsRole[] = ['admin', 'manager'],
  loginPath = '/admin/login',
) {
  const session = await getPayloadAdmin()
  if (!session) redirect(loginPath)
  const role = (session.user as { role?: OperationsRole }).role ?? 'admin'
  if (!allowedRoles.includes(role)) redirect(role === 'staff' ? '/staff/dashboard' : '/admin-dashboard')
  return { ...session, role }
}
