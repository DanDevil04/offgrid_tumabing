import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LogoutButton } from '@/components/account-panel'
import { ProfileForm } from '@/components/profile-form'
import { appAuth } from '@/lib/app-auth'

export default async function ProfilePage() {
  const user = await appAuth.currentUser()
  if (!user) redirect('/login')
  return (
    <main className="mx-auto min-h-[70vh] max-w-[1200px] px-5 py-12 md:px-8 md:py-16">
      <div className="flex flex-col justify-between gap-6 border-b border-black pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.3em] text-black/40">
            Customer portal / Profile
          </p>
          <h1 className="mt-3 text-5xl font-black uppercase tracking-[-.06em]">
            Hi, {user.name?.split(' ')[0]}
          </h1>
        </div>
        <LogoutButton />
      </div>
      <div className="grid gap-12 pt-10 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-2">
          <Link href="/profile" className="block bg-black px-4 py-3 text-xs font-bold text-white">
            My profile
          </Link>
          <Link href="/orders" className="block px-4 py-3 text-xs font-bold hover:bg-black/5">
            My orders
          </Link>
          <Link href="/track-order" className="block px-4 py-3 text-xs font-bold hover:bg-black/5">
            Track an order
          </Link>
        </aside>
        <ProfileForm
          values={{
            name: user.name ?? '',
            email: user.email,
            phone: user.phone ?? '',
            line1: user.address?.line1 ?? '',
            barangay: user.address?.barangay ?? '',
            city: user.address?.city ?? '',
            province: user.address?.province ?? '',
            postalCode: user.address?.postalCode ?? '',
          }}
        />
      </div>
    </main>
  )
}
