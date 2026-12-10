'use server'

import { getPayloadClient } from '@/lib/payload'

type ContactInput = {
  name: string
  email: string
  phone: string
  subject: 'order-support' | 'product-question' | 'returns' | 'collaboration' | 'other'
  message: string
}

export async function submitContact(input: ContactInput) {
  if (input.name.trim().length < 2) return { success: false, error: 'Enter your full name.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email))
    return { success: false, error: 'Enter a valid email address.' }
  if (input.message.trim().length < 15)
    return { success: false, error: 'Tell us a little more so we can help.' }
  const subjects: ContactInput['subject'][] = [
    'order-support',
    'product-question',
    'returns',
    'collaboration',
    'other',
  ]
  if (!subjects.includes(input.subject)) return { success: false, error: 'Choose a subject.' }
  const payload = await getPayloadClient()
  await payload.create({
    collection: 'contact-submissions',
    overrideAccess: false,
    data: {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      subject: input.subject,
      message: input.message.trim(),
    },
  })
  return { success: true }
}
