import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { getIP } from '@/lib/rateLimit'
import { hit } from '@/lib/rateLimitDb'
import { getRequestOrigin } from '@/lib/requestOrigin'
import { blockIp } from '@/lib/ipBlock'

// "Forgot password" on the SERVER (the browser auth client crashes inside
// some in-app browsers, e.g. Instagram's). The email link comes back through
// /auth/callback and lands on /reset-password.
export async function POST(req: NextRequest) {
  const ip = getIP(req)
  if (!(await hit(`forgot:ip:${ip}`, 5, 600))) {
    await blockIp(ip, 'forgot-password flood', 15)
    return NextResponse.json({ error: 'Too many requests. Please wait a few minutes and try again.' }, { status: 429 })
  }
  const body = await req.json().catch(() => ({}))
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 })

  // Always answer the same way so an attacker can't tell which emails exist.
  await supabaseServer().auth.resetPasswordForEmail(email, {
    redirectTo: `${getRequestOrigin(req)}/auth/callback?next=/reset-password`,
  }).catch(() => {})
  return NextResponse.json({ ok: true })
}
