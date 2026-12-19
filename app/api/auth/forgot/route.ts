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

  // The answer is the same for known and unknown emails, so an attacker can't
  // tell which accounts exist. A real send failure (SMTP down, redirect URL
  // not allowed in Supabase, rate limit) is reported so the page can explain it.
  try {
    const { error } = await supabaseServer().auth.resetPasswordForEmail(email, {
      redirectTo: `${getRequestOrigin(req)}/auth/callback?next=/reset-password`,
    })
    if (error) {
      console.error('Password reset email failed:', error.message)
      const rateLimited = /rate|limit|too many/i.test(error.message)
      return NextResponse.json(
        {
          error: rateLimited
            ? 'Too many reset emails were requested. Wait a few minutes and try again.'
            : 'We could not send the reset email right now. Please try again in a moment.',
        },
        { status: rateLimited ? 429 : 502 },
      )
    }
  } catch (err) {
    console.error('Password reset email failed:', err)
    return NextResponse.json(
      { error: 'We could not send the reset email right now. Please try again in a moment.' },
      { status: 502 },
    )
  }
  return NextResponse.json({ ok: true })
}
