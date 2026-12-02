import config from '@payload-config'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { appAuth } from '@/lib/app-auth'

function homeError(message: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: `/?mode=signup&error=${encodeURIComponent(message)}` },
  })
}

export async function POST(request: Request) {
  const formData = await request.formData()
  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  if (name.length < 2 || name.length > 80) return homeError('Enter your name.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return homeError('Enter a valid email address.')
  if (password.length < 8) return homeError('Use at least 8 characters for your password.')

  try {
    const payload = await getPayload({ config })
    await payload.create({
      collection: 'users',
      data: { name, email, password },
      overrideAccess: false,
    })
    const { token } = await appAuth.login(email, password)
    const response = new NextResponse(null, { status: 303, headers: { Location: '/dashboard' } })
    appAuth.setSession(response, token)
    return response
  } catch {
    return homeError('An account with this email may already exist.')
  }
}
