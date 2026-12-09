import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { runUptimeChecks } from '@/lib/monitoring/uptime'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Checks every target once and sends a Telegram alert if a site changed
// between up and down. Two ways in:
//   1. Vercel cron (see vercel.json) with the CRON_SECRET as a Bearer token.
//   2. Any free scheduler, with ?key=HEALTH_KEY — useful because the Vercel
//      Hobby plan runs cron jobs only once a day.
function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET || ''
  const given = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return true
  }
  const key = (process.env.HEALTH_KEY || '').trim()
  const urlKey = new URL(req.url).searchParams.get('key') || ''
  return key.length >= 8 && urlKey.length === key.length && timingSafeEqual(Buffer.from(urlKey), Buffer.from(key))
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const summary = await runUptimeChecks()
  if (summary.error) return NextResponse.json({ ok: false, ...summary }, { status: 500 })
  return NextResponse.json({ ok: true, ...summary })
}
