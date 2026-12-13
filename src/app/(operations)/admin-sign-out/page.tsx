'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function AdminSignOutPage() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)

  async function signOut() {
    if (pending) return
    setPending(true)
    setError(false)
    try {
      const response = await fetch('/api/admins/logout?allSessions=false', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
      })
      if (!response.ok) throw new Error('Sign out failed')
      window.location.replace('/admin/login')
    } catch {
      setError(true)
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f4f1] p-6 text-black">
      <section className="w-full max-w-md border border-black/15 bg-white p-8">
        <p className="text-xs font-bold uppercase tracking-widest">OFFGRID / Operations</p>
        <h1 className="mt-4 text-3xl font-black uppercase">Sign out?</h1>
        <p className="mt-3 text-sm">End your current admin session securely.</p>
        <button type="button" disabled={pending} onClick={signOut} className="mt-6 w-full bg-black p-4 text-sm font-bold text-white disabled:opacity-50">
          {pending ? 'Signing out...' : 'Confirm sign out'}
        </button>
        {error && <p role="alert" className="mt-3 text-sm">Unable to sign out. Please try again.</p>}
        <Link href="/admin-dashboard" className="mt-4 inline-block text-sm underline">Cancel</Link>
      </section>
    </main>
  )
}
