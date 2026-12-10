'use server'

import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'

export async function loginCustomer(input: { email: string; password: string }) {
  if (!input.email || !input.password)
    return { success: false, error: 'Enter your email and password.' }
  try {
    await appAuth.login(input.email.trim().toLowerCase(), input.password)
    return { success: true }
  } catch {
    return { success: false, error: 'Email or password is incorrect.' }
  }
}

export async function registerCustomer(input: { name: string; email: string; password: string }) {
  if (input.name.trim().length < 2) return { success: false, error: 'Enter your full name.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email))
    return { success: false, error: 'Enter a valid email address.' }
  if (input.password.length < 8)
    return { success: false, error: 'Password must contain at least 8 characters.' }
  try {
    const payload = await getPayloadClient()
    await payload.create({
      collection: 'users',
      overrideAccess: false,
      data: {
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        password: input.password,
      },
    })
    await appAuth.login(input.email.trim().toLowerCase(), input.password)
    return { success: true }
  } catch {
    return { success: false, error: 'An account with this email may already exist.' }
  }
}

export async function logoutCustomer() {
  await appAuth.logout()
  return { success: true }
}
