'use client'

import { useState } from 'react'

export function StaffSignOut() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  return <div><button type="button" disabled={pending} className="text-xs font-bold uppercase tracking-widest text-white/75 hover:text-white" onClick={async () => {
    setPending(true)
    setError(false)
    try {
      const response = await fetch('/api/admins/logout', { method: 'POST', credentials: 'same-origin' })
      if (!response.ok) throw new Error('Sign out failed')
      window.location.assign('/staff/login')
    } catch {
      setError(true)
      setPending(false)
    }
  }}>{pending ? 'Signing out...' : 'Sign out'}</button>{error && <p role="alert" className="mt-2 text-xs text-white/80">Unable to sign out. Try again.</p>}</div>
}
