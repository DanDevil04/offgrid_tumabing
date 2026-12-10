import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AccountAuthPanel } from '@/components/account-panel'
import { appAuth } from '@/lib/app-auth'

export default async function CustomerLoginPage() {
  if (await appAuth.currentUser()) redirect('/profile')
  return (
    <main className="mx-auto grid min-h-[75vh] max-w-[1200px] gap-12 px-5 py-14 md:grid-cols-[1fr_1fr] md:items-center md:px-8">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
          Customer portal
        </p>
        <h1 className="mt-4 text-6xl font-black uppercase leading-[.88] tracking-[-.065em] md:text-8xl">
          Your route.
          <br />
          Your archive.
        </h1>
        <p className="mt-7 max-w-md text-sm leading-7 text-black/55">
          Sign in to manage your profile, review every order and follow your pieces from our studio
          to your door.
        </p>
      </div>
      <div>
        <AccountAuthPanel initialMode="login" />
        <p className="mt-6 text-center text-xs text-black/50">
          New to OFFGRID?{' '}
          <Link href="/register" className="font-bold text-black underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  )
}
