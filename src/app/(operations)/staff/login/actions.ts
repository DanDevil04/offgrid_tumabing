'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayloadClient } from '@/lib/payload'

export async function signInStaff(formData: FormData) {
  const input = String(formData.get('email') ?? '').trim().toLowerCase()
  const email = input.includes('@') ? input : input + '@offgrid.ph'
  const password = String(formData.get('password') ?? '')
  if (!input || !password) redirect('/staff/login?error=1')
  const payload = await getPayloadClient()
  let token: string | undefined
  let exp: number | undefined
  try {
    const result = await payload.login({
      collection: 'admins',
      data: { email, password },
      overrideAccess: false,
    })
    if (result.user?.role === 'staff') {
      token = result.token
      exp = result.exp
    }
  } catch {
    // Keep authentication errors generic.
  }
  if (!token) redirect('/staff/login?error=1')
  const cookieStore = await cookies()
  cookieStore.set(payload.config.cookiePrefix + '-token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date((exp ?? Math.floor(Date.now() / 1000) + 7200) * 1000),
  })
  redirect('/staff/dashboard')
}
