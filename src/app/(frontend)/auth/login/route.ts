import { appAuth } from '@/lib/app-auth'
import { NextResponse } from 'next/server'

function homeError(message: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: `/?mode=login&error=${encodeURIComponent(message)}` },
  })
}

export async function POST(request: Request) {
  const formData = await request.formData()
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  if (!email || !password) return homeError('Enter your email and password.')

  try {
    const { token } = await appAuth.login(email, password)
    const response = new NextResponse(null, { status: 303, headers: { Location: '/dashboard' } })
    appAuth.setSession(response, token)
    return response
  } catch {
    return homeError('The email or password is incorrect.')
  }
}
