import 'server-only'

import config from '@payload-config'
import { cookies } from 'next/headers'
import type { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import type { User } from '@/payload-types'

const APP_SESSION_COOKIE = 'app-session'
const SESSION_SECONDS = 60 * 60 * 24 * 7

function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'none' as const,
    secure: true,
    partitioned: true,
    path: '/',
  }
}

export function createAppAuth(appUserCollection: 'users') {
  return {
    async login(email: string, password: string) {
      const payload = await getPayload({ config })
      const result = await payload.login({
        collection: appUserCollection,
        data: { email, password },
      })

      if (!result.token) throw new Error('Unable to start a session.')

      return { token: result.token, user: result.user }
    },

    setSession(response: NextResponse, token: string) {
      response.cookies.set(APP_SESSION_COOKIE, token, {
        ...sessionCookieOptions(),
        maxAge: SESSION_SECONDS,
      })
    },

    clearSession(response: NextResponse) {
      response.cookies.set(APP_SESSION_COOKIE, '', {
        ...sessionCookieOptions(),
        maxAge: 0,
      })
    },

    async currentUser(): Promise<User | null> {
      const token = (await cookies()).get(APP_SESSION_COOKIE)?.value
      if (!token) return null

      const payload = await getPayload({ config })
      const authHeaders = new Headers({ Authorization: `JWT ${token}` })
      const { user } = await payload.auth({ headers: authHeaders })

      if (!user || user.collection !== appUserCollection) return null
      return user as User
    },
  }
}

export const appAuth = createAppAuth('users')
