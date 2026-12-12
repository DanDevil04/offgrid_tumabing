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

const groups = [
  { label: 'Workspace', entries: links.slice(0, 1) },
  { label: 'Catalog & stock', entries: links.slice(1, 4) },
  { label: 'Commerce', entries: links.slice(4, 9) },
  { label: 'Analytics', entries: links.slice(9, 11) },
  { label: 'Administration', entries: links.slice(11) },
]

export function AdminShell({
  children,
  active = 'Overview',
}: {
  children: React.ReactNode
  active?: string
}) {
  return (
    <div className="og-admin min-h-screen bg-[#f3f4f1] lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="og-admin-sidebar border-b border-white/10 bg-[#111] p-5 text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-b-0">
        <div className="flex items-end justify-between lg:block">
          <div>
            <Link href="/admin-dashboard" className="text-2xl font-black tracking-[-.08em]">
              OFFGRID
            </Link>
            <p className="mt-1 text-[9px] uppercase tracking-[.25em] text-white/35">
              Operations console
            </p>
          </div>
          <div className="mt-4 flex gap-4 text-[10px] font-bold uppercase tracking-widest text-white/65">
            <Link href="/">View store</Link>
            <Link href="/admin/logout">Sign out</Link>
          </div>
        </div>
        <nav aria-label="Operations navigation" className="mt-5 hidden gap-1 lg:grid">
          {groups.map(group => <div key={group.label} className="grid gap-0.5"><p className="og-nav-heading">{group.label}</p>{group.entries.map(([label, href]) => (
            <Link
              key={label}
              href={href}
              aria-current={active === label ? 'page' : undefined}
              className={`og-nav-link px-3 py-2.5 text-xs font-semibold ${active === label ? 'bg-white text-black' : 'text-white/65 hover:text-white'}`}
            >
              {label}
            </Link>
          ))}</div>)}
        </nav>
        <nav aria-label="Mobile operations navigation" className="mt-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {links.map(([label, href]) => (
            <Link
              key={label}
              href={href}
              aria-current={active === label ? 'page' : undefined}
              className={`og-nav-link shrink-0 px-3 py-2 text-[10px] font-bold ${active === label ? 'bg-white text-black' : 'bg-white/5 text-white/60'}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0"><div className="og-admin-topbar"><span>OFFGRID / Operations</span><span>{active}</span></div>{children}</div>
    </div>
  )
}
