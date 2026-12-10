import { getPayloadClient } from '@/lib/payload'

export const manualPaymentMethods = ['gcash', 'maya'] as const
export type ManualPaymentMethod = (typeof manualPaymentMethods)[number]

export function isManualPaymentMethod(value: string): value is ManualPaymentMethod {
  return manualPaymentMethods.includes(value as ManualPaymentMethod)
}

export async function getPaymentInstructions(method: string) {
  const payload = await getPayloadClient()
  const settings = await payload.findGlobal({
    slug: 'system-settings',
    overrideAccess: true,
  })

  if (method === 'cod') {
    return {
      label: 'Cash on delivery',
      lines: [
        settings.codInstructions ||
          'Prepare the exact amount. Payment is recorded only after confirmed collection.',
      ],
    }
  }

  if (method === 'gcash' || method === 'maya') {
    const details = settings[method]
    return {
      label: method === 'gcash' ? 'GCash' : 'Maya',
      lines: [
        details?.accountName ? `Account name: ${details.accountName}` : '',
        details?.accountNumber ? `Account number: ${details.accountNumber}` : '',
        details?.instructions || '',
      ].filter(Boolean),
    }
  }

  return { label: 'Payment', lines: [] }
}
