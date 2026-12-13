'use client'

import Link from 'next/link'
import { useState } from 'react'
import { AdminGlyph } from '@/components/admin-glyph'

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
  const [collapsed,setCollapsed]=useState(false)
  const [mobileOpen,setMobileOpen]=useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState(false)
  async function signOut() {
    if (signingOut) return
    setSigningOut(true)
    setSignOutError(false)
    try {
      const response = await fetch('/api/admins/logout?allSessions=false', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
      })
      if (!response.ok) throw new Error('Sign out failed')
      window.location.assign('/admin/login')
    } catch {
      setSignOutError(true)
      setSigningOut(false)
    }
  }
  return (
    <div className={'og-admin og-bi-shell min-h-screen '+(collapsed?'og-shell-collapsed':'')}>
      {mobileOpen&&<button aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={()=>setMobileOpen(false)}/>}
      <aside className={'og-admin-sidebar og-bi-sidebar bg-[#0a0a0b] p-3 text-white '+(mobileOpen?'og-mobile-open':'')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="og-brand">
            <Link href="/admin-dashboard" className="text-2xl font-black tracking-[-.08em]">
              OFFGRID
            </Link>
            <p className="mt-1 text-[9px] uppercase tracking-[.25em] text-white/35">
              Operations console
            </p>
          </div>
          <button type="button" className="hidden lg:block rounded border border-white/20 px-2 py-1 text-xs" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} aria-expanded={!collapsed}>{collapsed?'»':'«'}</button>
          <div className="og-shell-actions mt-2 flex gap-3 text-[10px] font-bold uppercase tracking-widest text-white/65">
            <Link href="/">View store</Link>
            <button type="button" disabled={signingOut} onClick={signOut} className="hover:text-white disabled:opacity-50">{signingOut ? 'Signing out...' : 'Sign out'}</button>
            {signOutError && <span role="alert" className="text-white/80">Unable to sign out. Try again.</span>}
          </div>
        </div>
        <nav aria-label="Operations navigation" className="mt-5 grid gap-1">
          {groups.map(group => <div key={group.label} className="grid gap-0.5"><p className="og-nav-heading">{group.label}</p>{group.entries.map(([label, href]) => (
            <Link
              key={label}
              href={href}
              aria-current={active === label ? 'page' : undefined}
              className={`og-nav-link flex items-center gap-2 px-3 py-2.5 text-xs font-semibold ${active === label ? 'bg-white text-black' : 'text-white/65 hover:text-white'}`}
            >
              <AdminGlyph name={label}/><span className="og-nav-label">{label}</span>
            </Link>
          ))}</div>)}
        </nav>
      </aside>
      <div className="min-w-0"><div className="og-admin-topbar"><div className="flex items-center gap-3"><button type="button" aria-expanded={mobileOpen} aria-label="Open navigation" onClick={()=>setMobileOpen(true)} className="rounded border px-2 py-1 lg:hidden">☰</button><span>OFFGRID / Operations</span></div><span>{active}</span></div>{children}</div>
    </div>
  )
}
