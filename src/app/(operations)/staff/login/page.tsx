import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getPayloadAdmin } from '@/lib/admin-auth'
import { signInStaff } from './actions'

export default async function StaffLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await getPayloadAdmin()
  if (session?.user.role === 'staff') redirect('/staff/dashboard')
  if (session) redirect('/admin-dashboard')
  const { error } = await searchParams
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-between bg-[#111] p-8 text-white md:p-16">
        <Link href="/" className="w-fit text-3xl font-black tracking-[-.08em]">OFFGRID</Link>
        <div className="py-16">
          <p className="text-xs font-bold uppercase tracking-[.3em] text-white/55">Retail operations / Staff access</p>
          <h1 className="mt-6 text-6xl font-black uppercase leading-[.9] tracking-[-.065em] md:text-8xl">On the<br/>floor.</h1>
          <p className="mt-6 max-w-sm text-sm leading-7 text-white/65">Your register, store inventory and printable receipts in one dedicated workspace.</p>
        </div>
        <p className="text-xs uppercase tracking-widest text-white/45">Authorized personnel only</p>
      </section>
      <section className="flex items-center justify-center p-6 md:p-16">
        <div className="w-full max-w-md">
          <p className="text-xs font-bold uppercase tracking-[.25em] text-black/50">OFFGRID Staff Portal</p>
          <h2 className="mt-3 text-4xl font-black uppercase tracking-tight">Sign in.</h2>
          <form action={signInStaff} className="mt-8 space-y-6">
            <label className="block text-xs font-bold uppercase tracking-widest">Email or staff username
              <input name="email" autoComplete="username" required maxLength={254} className="mt-2 block w-full border border-black/25 bg-white p-4 text-sm normal-case tracking-normal" placeholder="Staff email or username"/>
            </label>
            <label className="block text-xs font-bold uppercase tracking-widest">Password
              <input name="password" type="password" autoComplete="current-password" required className="mt-2 block w-full border border-black/25 bg-white p-4 text-sm normal-case tracking-normal"/>
            </label>
            {error && <p role="alert" className="bg-red-50 p-4 text-sm text-red-800">Unable to sign in with these staff credentials.</p>}
            <button className="w-full bg-black px-5 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-black/80">Sign in to staff portal</button>
          </form>
          <div className="mt-8 flex flex-wrap gap-5 text-xs font-semibold"><Link href="/admin/login" className="underline">Admin login</Link><Link href="/login" className="underline">Customer login</Link></div>
        </div>
      </section>
    </main>
  )
}
