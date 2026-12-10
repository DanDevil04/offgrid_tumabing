import { cookies } from 'next/headers'
import { getPayloadClient } from '@/lib/payload'

const APP_SESSION = 'app-session'

export function createAppAuth(collection: 'users') {
  return {
    async currentUser() {
      const token = (await cookies()).get(APP_SESSION)?.value
      if (!token) return null
      const payload = await getPayloadClient()
      const authHeaders = new Headers({ Authorization: `JWT ${token}` })
      const { user } = await payload.auth({ headers: authHeaders })
      return user?.collection === collection ? user : null
    },
    async login(email: string, password: string) {
      const payload = await getPayloadClient()
      const result = await payload.login({
        collection,
        data: { email, password },
        overrideAccess: false,
      })
      if (!result.token || !result.user || result.user.collection !== collection)
        throw new Error('Invalid email or password.')
      const cookieStore = await cookies()
      cookieStore.set(APP_SESSION, result.token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      })
      return result.user
    },
    async logout() {
      const cookieStore = await cookies()
      cookieStore.delete(APP_SESSION)
    },
  }
}

export const appAuth = createAppAuth('users')
