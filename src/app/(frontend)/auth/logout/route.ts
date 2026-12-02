import { appAuth } from '@/lib/app-auth'
import { NextResponse } from 'next/server'

export async function POST() {
  const response = new NextResponse(null, { status: 303, headers: { Location: '/' } })
  appAuth.clearSession(response)
  return response
}
