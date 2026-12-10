import Link from 'next/link'
import { AdminPage } from '@/components/admin-page'
import { requirePayloadAdmin } from '@/lib/admin-auth'

export default async function AdminSettingsPage() {
  const session = await requirePayloadAdmin(['admin'])
  const settings = await session.payload.findGlobal({
    slug: 'system-settings',
    overrideAccess: false,
    user: session.user,
  })
  const values = [
    ['Store name', settings.storeName || 'OFFGRID'],
    ['Support email', settings.supportEmail || '—'],
    ['Support phone', settings.supportPhone || '—'],
    [
      'Free shipping threshold',
      `₱${(settings.freeShippingThreshold ?? 0).toLocaleString('en-PH')}`,
    ],
    ['Standard shipping', `₱${(settings.standardShippingFee ?? 0).toLocaleString('en-PH')}`],
    ['Low-stock threshold', `${settings.lowStockThreshold ?? 5} units`],
    ['Physical store', settings.physicalStoreName || '—'],
    [
      'GCash payments',
      settings.gcash?.accountName && settings.gcash?.accountNumber
        ? `${settings.gcash.accountName} · ${settings.gcash.accountNumber}`
        : 'Not configured',
    ],
    [
      'Maya payments',
      settings.maya?.accountName && settings.maya?.accountNumber
        ? `${settings.maya.accountName} · ${settings.maya.accountNumber}`
        : 'Not configured',
    ],
    ['Maintenance mode', settings.maintenanceMode ? 'Enabled' : 'Disabled'],
  ]
  return (
    <AdminPage
      active="Settings"
      eyebrow="Administrator only"
      title="System settings"
      description="Central configuration for customer support, shipping, manual payment instructions, inventory alerts and store operations."
      action={{ label: 'Edit settings', href: '/admin/globals/system-settings' }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        {values.map(([label, value]) => (
          <div key={label} className="bg-white p-6">
            <p className="text-[9px] font-bold uppercase tracking-widest text-black/40">{label}</p>
            <p className="mt-3 text-sm font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 border border-black/10 bg-[#e7e7e1] p-6">
        <h2 className="font-black uppercase">Admin configuration</h2>
        <p className="mt-2 text-xs leading-5 text-black/50">
          Changes are managed through the secure Payload settings screen and take effect for
          connected operations.
        </p>
        <Link
          href="/admin/globals/system-settings"
          className="mt-4 inline-block text-xs font-bold uppercase underline"
        >
          Open secure settings
        </Link>
      </div>
    </AdminPage>
  )
}
