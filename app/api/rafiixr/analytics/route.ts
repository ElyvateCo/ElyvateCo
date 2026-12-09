import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPlatformAdmin } from '@/lib/platformAdmin'

export const dynamic = 'force-dynamic'

const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 })

// Page views for the main admin panel: totals, a 30 day series, the busiest
// stores and the busiest pages. All from our own table — no third party.
export async function GET() {
  if (!(await getPlatformAdmin())) return notFound()
  const db = supabaseAdmin()

  const now = new Date()
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)
  const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000)

  const WINDOW_DAYS = 30

  const [today, week, prevWeek, month, recent] = await Promise.all([
    db.from('page_views').select('*', { count: 'exact', head: true }).gte('created_at', startOfToday.toISOString()),
    db.from('page_views').select('*', { count: 'exact', head: true }).gte('created_at', daysAgo(7).toISOString()),
    db.from('page_views').select('*', { count: 'exact', head: true }).gte('created_at', daysAgo(14).toISOString()).lt('created_at', daysAgo(7).toISOString()),
    db.from('page_views').select('*', { count: 'exact', head: true }).gte('created_at', daysAgo(WINDOW_DAYS).toISOString()),
    db.from('page_views')
      .select('store_id, path, device, created_at')
      .gte('created_at', daysAgo(WINDOW_DAYS).toISOString())
      .order('created_at', { ascending: false })
      .limit(20000),
  ])

  const firstError = today.error || recent.error
  if (firstError) {
    return NextResponse.json({
      ok: false,
      error: /page_views/.test(firstError.message) ? 'Run supabase-migration-monitoring.sql first' : firstError.message,
    })
  }

  const rows = (recent.data ?? []) as { store_id: string | null; path: string; device: string | null; created_at: string }[]

  // One bar per day for the last 30 days (oldest first).
  const dayKeys: string[] = []
  for (let i = WINDOW_DAYS - 1; i >= 0; i--) dayKeys.push(daysAgo(i).toISOString().slice(0, 10))
  const perDay = new Map<string, number>(dayKeys.map(k => [k, 0]))
  const lastWeek = daysAgo(7).getTime()

  const storeCount = new Map<string, number>()
  const pathCount = new Map<string, number>()
  let mobile = 0
  let desktop = 0

  for (const r of rows) {
    const day = r.created_at.slice(0, 10)
    if (perDay.has(day)) perDay.set(day, (perDay.get(day) ?? 0) + 1)

    if (new Date(r.created_at).getTime() >= lastWeek) {
      const key = r.store_id || ''
      storeCount.set(key, (storeCount.get(key) ?? 0) + 1)
      pathCount.set(r.path, (pathCount.get(r.path) ?? 0) + 1)
      if (r.device === 'mobile') mobile++
      else desktop++
    }
  }

  const topStoreIds = [...storeCount.entries()].filter(([id]) => id).sort((a, b) => b[1] - a[1]).slice(0, 8)
  const names = new Map<string, string>()
  if (topStoreIds.length) {
    const { data } = await db.from('stores').select('id, store_name, subdomain').in('id', topStoreIds.map(([id]) => id))
    for (const s of (data ?? []) as { id: string; store_name: string | null; subdomain: string | null }[]) {
      names.set(s.id, s.store_name || s.subdomain || 'Store')
    }
  }
  const platformViews = storeCount.get('') ?? 0

  return NextResponse.json({
    ok: true,
    totals: { today: today.count ?? 0, week: week.count ?? 0, prevWeek: prevWeek.count ?? 0, month: month.count ?? 0 },
    series: dayKeys.map(d => ({ day: d, views: perDay.get(d) ?? 0 })),
    topStores: topStoreIds.map(([id, views]) => ({ id, name: names.get(id) ?? 'Store', views })),
    platformViews,
    topPages: [...pathCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([path, views]) => ({ path, views })),
    devices: { mobile, desktop },
  })
}
