import Link from 'next/link'

const links = [
  ['Overview', '/admin-dashboard'],
  ['Products', '/admin-products'],
  ['Categories', '/admin-categories'],
  ['Inventory', '/admin-inventory'],
  ['Orders', '/admin-orders'],
  ['Point of Sale', '/pos'],
  ['Customers', '/admin-customers'],
  ['Transactions', '/admin-transactions'],
  ['Payment Verification', '/admin-payments'],
  ['Sales Reports', '/admin-reports/sales'],
  ['Inventory Reports', '/admin-reports/inventory'],
  ['Staff', '/admin-staff'],
  ['Settings', '/admin-settings'],
]

export function AdminShell({
  children,
  active = 'Overview',
}: {
  children: React.ReactNode
  active?: string
}) {
  return (
    <div className="min-h-screen bg-[#f1f1ed] lg:grid lg:grid-cols-[230px_1fr]">
      <aside className="border-b border-black/10 bg-[#111] p-6 text-white lg:min-h-screen lg:border-b-0">
        <div className="flex items-end justify-between lg:block">
          <div>
            <Link href="/admin-dashboard" className="text-2xl font-black tracking-[-.08em]">
              OFFGRID
            </Link>
            <p className="mt-1 text-[9px] uppercase tracking-[.25em] text-white/35">
              Operations console
            </p>
          </div>
          <div className="flex gap-4 text-[9px] font-bold uppercase tracking-widest text-white/50">
            <Link href="/">View store</Link>
            <Link href="/admin/logout">Sign out</Link>
          </div>
        </div>
        <nav className="mt-8 hidden gap-1 lg:grid">
          {links.map(([label, href]) => (
            <Link
              key={label}
              href={href}
              className={`px-3 py-3 text-xs font-semibold ${active === label ? 'bg-white text-black' : 'text-white/55 hover:text-white'}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <nav className="mt-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {links.map(([label, href]) => (
            <Link
              key={label}
              href={href}
              className={`shrink-0 px-3 py-2 text-[10px] font-bold ${active === label ? 'bg-white text-black' : 'bg-white/5 text-white/60'}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
