import { redirect } from 'next/navigation'
import { appAuth } from '@/lib/app-auth'

export default async function AccountPage() {
  const user = await appAuth.currentUser()
  redirect(user ? '/profile' : '/login')
}
