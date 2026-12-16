import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPlatformAdmin } from '@/lib/platformAdmin'
import { loadTrialSettings, loadProLockSettings, loadPaymentSettings, clearPlatformSettingsCache } from '@/lib/platformSettings'

export const dynamic = 'force-dynamic'
const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 })

// A plain date from <input type="date"> ("2026-12-16") has no time zone.
// The start of a window means the start of that day, and the end means the
// very end of that day, so a window that ends "today" still works today.
function parseDateValue(v: string, endOfDay: boolean): number {
  const s = v.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return Date.parse(`${s}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`)
  return Date.parse(s)
}

export async function GET() {
  if (!(await getPlatformAdmin())) return notFound()
  return NextResponse.json({
    trial: await loadTrialSettings(true),
    lock: await loadProLockSettings(true),
    payments: await loadPaymentSettings(true),
  })
}

// The master free-trial switch: ON gives EVERY store without a paid plan Pro
// features (old and new); OFF turns the free trial off for every store at
// once. start_at / end_at define the launch window. Leave them null to keep
// it on until the switch is turned OFF.
export async function PUT(req: NextRequest) {
  if (!(await getPlatformAdmin())) return notFound()
  const body = await req.json().catch(() => ({}))
  const current = await loadTrialSettings(true)
  const days = body.days === undefined ? current.days : Number(body.days)
  if (!Number.isInteger(days) || days < 1 || days > 365) return NextResponse.json({ error: 'Trial length must be 1 to 365 days' }, { status: 400 })
  const enabled = body.enabled === undefined ? current.enabled : body.enabled === true

  let start_at = current.start_at
  if (body.start_at !== undefined) {
    if (body.start_at === null || body.start_at === '') start_at = null
    else {
      const t = parseDateValue(String(body.start_at), false)
      if (!Number.isFinite(t)) return NextResponse.json({ error: 'Invalid start date' }, { status: 400 })
      start_at = new Date(t).toISOString()
    }
  }
  let end_at = current.end_at
  if (body.end_at !== undefined) {
    if (body.end_at === null || body.end_at === '') end_at = null
    else {
      const t = parseDateValue(String(body.end_at), true)
      if (!Number.isFinite(t)) return NextResponse.json({ error: 'Invalid end date' }, { status: 400 })
      end_at = new Date(t).toISOString()
    }
  }
  if (start_at && end_at && Date.parse(start_at) >= Date.parse(end_at)) {
    return NextResponse.json({ error: 'End date must be after start date' }, { status: 400 })
  }

  const { error } = await supabaseAdmin().from('platform_settings').upsert(
    { key: 'free_trial', value: { enabled, days, start_at, end_at }, updated_at: new Date().toISOString() },
    { onConflict: 'key' },
  )
  if (error) {
    return NextResponse.json({ error: /platform_settings/.test(error.message) ? 'Run supabase-migration-round3.sql first' : error.message }, { status: 500 })
  }
  // The Pro lock switch is optional in the body. Only touched when sent, so
  // the trial card and the lock card can each save without the other.
  let lockEnabled: boolean | null = null
  if (body.proLock !== undefined) {
    lockEnabled = body.proLock === true
    const { error: lockError } = await supabaseAdmin().from('platform_settings').upsert(
      { key: 'pro_lock', value: { enabled: lockEnabled }, updated_at: new Date().toISOString() },
      { onConflict: 'key' },
    )
    if (lockError) {
      return NextResponse.json({ error: /platform_settings/.test(lockError.message) ? 'Run supabase-migration-round3.sql first' : lockError.message }, { status: 500 })
    }
  }
  // The payments switch (paid plans open / coming soon). Optional in the body.
  let paymentsOpen: boolean | null = null
  if (body.paymentsOpen !== undefined) {
    paymentsOpen = body.paymentsOpen === true
    const { error: payError } = await supabaseAdmin().from('platform_settings').upsert(
      { key: 'payments_open', value: { enabled: paymentsOpen }, updated_at: new Date().toISOString() },
      { onConflict: 'key' },
    )
    if (payError) {
      return NextResponse.json({ error: /platform_settings/.test(payError.message) ? 'Run supabase-migration-round3.sql first' : payError.message }, { status: 500 })
    }
  }
  clearPlatformSettingsCache()
  return NextResponse.json({
    ok: true,
    trial: { enabled, days, start_at, end_at },
    lock: lockEnabled === null ? await loadProLockSettings(true) : { enabled: lockEnabled },
    payments: paymentsOpen === null ? await loadPaymentSettings(true) : { enabled: paymentsOpen },
  })
}
