'use server'

import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'

type ProfileInput = {
  name: string
  phone: string
  line1: string
  barangay: string
  city: string
  province: string
  postalCode: string
}

export async function updateProfile(input: ProfileInput) {
  const user = await appAuth.currentUser()
  if (!user) return { success: false, error: 'Please sign in again.' }
  if (input.name.trim().length < 2) return { success: false, error: 'Enter your full name.' }
  if (input.phone && input.phone.replace(/\D/g, '').length < 10)
    return { success: false, error: 'Enter a valid contact number.' }
  const payload = await getPayloadClient()
  await payload.update({
    collection: 'users',
    id: user.id,
    overrideAccess: false,
    user,
    data: {
      name: input.name.trim(),
      phone: input.phone.trim(),
      address: {
        line1: input.line1.trim(),
        barangay: input.barangay.trim(),
        city: input.city.trim(),
        province: input.province.trim(),
        postalCode: input.postalCode.trim(),
      },
    },
  })
  return { success: true }
}
