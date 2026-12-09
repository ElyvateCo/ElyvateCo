import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPlatformAdmin } from '@/lib/platformAdmin'
import { runUptimeChecks, telegramConfigured } from '@/lib/monitoring/uptime'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 })

type Row = {
  target: string; label: string; url: string; ok: boolean
  status: number | null; ms: number | null; error: string | null; checked_at: string
}

// Latest state of every monitored address, its uptime over the last day and
// the last few failures.
export async function GET() {
  if (!(await getPlatformAdmin())) return notFound()
  const db = supabaseAdmin()
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

  const [recent, day] = await Promise.all([
    db.from('uptime_checks')
      .select('target, label, url, ok, status, ms, error, checked_at')
      .order('checked_at', { ascending: false })
      .limit(300),
    db.from('uptime_checks')
      .select('target, ok')
      .gte('checked_at', since)
      .limit(5000),
  ])

  if (recent.error) {
    return NextResponse.json({
      ok: false,
      error: /uptime_checks/.test(recent.error.message) ? 'Run supabase-migration-monitoring.sql first' : recent.error.message,
    })
  }

  const rows = (recent.data ?? []) as Row[]
  const latest = new Map<string, Row>()
  for (const r of rows) if (!latest.has(r.target)) latest.set(r.target, r)

  const dayTotal = new Map<string, number>()
  const dayUp = new Map<string, number>()
  for (const r of (day.data ?? []) as { target: string; ok: boolean }[]) {
    dayTotal.set(r.target, (dayTotal.get(r.target) ?? 0) + 1)
    if (r.ok) dayUp.set(r.target, (dayUp.get(r.target) ?? 0) + 1)
  }

  return NextResponse.json({
    ok: true,
    telegram: telegramConfigured(),
    healthKey: (process.env.HEALTH_KEY || '').length >= 8,
    lastRun: rows[0]?.checked_at ?? null,
    targets: [...latest.values()].map(r => {
      const total = dayTotal.get(r.target) ?? 0
      return {
        target: r.target,
        label: r.label,
        url: r.url,
        up: r.ok,
        status: r.status,
        ms: r.ms,
        error: r.error,
        checkedAt: r.checked_at,
        uptime24h: total ? Math.round(((dayUp.get(r.target) ?? 0) / total) * 1000) / 10 : null,
      }
    }),
    failures: rows.filter(r => !r.ok).slice(0, 15).map(r => ({
      target: r.target, label: r.label, url: r.url, status: r.status, error: r.error, checkedAt: r.checked_at,
    })),
  })
}

// "Check now" button: runs the checks at once and returns the result.
export async function POST() {
  if (!(await getPlatformAdmin())) return notFound()
  const summary = await runUptimeChecks()
  return NextResponse.json(summary, { status: summary.error ? 500 : 200 })
}
