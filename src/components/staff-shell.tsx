import Link from 'next/link'
import { StaffSignOut } from './staff-sign-out'

export function StaffShell({ children, active, name }: { children: React.ReactNode; active: string; name: string }) {
  const links = [['Point of Sale', '/staff/dashboard'], ['Store inventory', '/staff/inventory']]
  return (
    <div className="og-admin min-h-screen bg-[#f3f4f1] lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="og-admin-sidebar bg-[#111] p-5 text-white lg:sticky lg:top-0 lg:h-screen">
        <Link href="/staff/dashboard" className="text-2xl font-black tracking-[-.08em]">OFFGRID</Link>
        <p className="mt-1 text-[9px] uppercase tracking-[.25em] text-white/55">Staff workspace</p>
        <div className="mt-6 border-y border-white/15 py-4"><p className="text-xs font-bold">{name}</p><p className="mt-1 text-[10px] uppercase tracking-widest text-white/50">Store staff</p></div>
        <nav aria-label="Staff navigation" className="mt-6 flex flex-wrap gap-2 lg:grid">{links.map(([label, href]) => <Link key={href} href={href} aria-current={active === label ? 'page' : undefined} className={'og-nav-link px-4 py-3 text-xs font-semibold ' + (active === label ? 'bg-white text-black' : 'text-white/65 hover:text-white')}>{label}</Link>)}</nav>
        <div className="mt-6"><StaffSignOut /></div>
      </aside>
      <div className="min-w-0"><div className="og-admin-topbar"><span>OFFGRID / Staff</span><span>{active}</span></div>{children}</div>
    </div>
  )
}
