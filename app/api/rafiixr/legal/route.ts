import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPlatformAdmin } from '@/lib/platformAdmin'
import { DEFAULT_LEGAL, loadLegalDetails, sanitizeLegal } from '@/lib/legalSettings'

export const dynamic = 'force-dynamic'
const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 })
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

export async function GET() {
  if (!(await getPlatformAdmin())) return notFound()
  return NextResponse.json({ details: await loadLegalDetails() })
}

export async function PUT(req: NextRequest) {
  if (!(await getPlatformAdmin())) return notFound()
  const body = await req.json().catch(() => ({}))
  const current = await loadLegalDetails()

  // Check the fields the owner typed before saving.
  const emailRaw = body.email === undefined ? current.email : String(body.email).trim().toLowerCase()
  if (emailRaw && !isEmail(emailRaw)) return NextResponse.json({ error: 'Support email is not a valid email address' }, { status: 400 })
  for (const [key, label] of [['refundDays', 'Refund window'], ['noticeDays', 'Shutdown notice'], ['replyDays', 'Reply time']] as const) {
    if (body[key] === undefined) continue
    const n = Number(body[key])
    if (!Number.isInteger(n) || n < 1 || n > 365) return NextResponse.json({ error: `${label} must be a whole number from 1 to 365` }, { status: 400 })
  }

  const next = sanitizeLegal(body, current)
  const details = { ...next, updated: new Date().toISOString() }
  const { error } = await supabaseAdmin().from('platform_settings').upsert(
    { key: 'legal_details', value: details, updated_at: new Date().toISOString() },
    { onConflict: 'key' },
  )
  if (error) {
    return NextResponse.json({ error: /platform_settings/.test(error.message) ? 'Run supabase-migration-round3.sql first' : error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true, details })
}

// Clear the saved details and go back to the built-in defaults.
export async function DELETE() {
  if (!(await getPlatformAdmin())) return notFound()
  await supabaseAdmin().from('platform_settings').delete().eq('key', 'legal_details')
  return NextResponse.json({ ok: true, details: DEFAULT_LEGAL })
}
