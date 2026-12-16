import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPlatformAdmin, ownerEmailMap } from '@/lib/platformAdmin'
import { loadTrialSettings, trialWindowActive } from '@/lib/platformSettings'

export const dynamic = 'force-dynamic'

type ReconcileRun = {
  checked?: number
  paid?: number
  cancelled?: number
  needsReview?: number
  skipped?: number
  at?: string
}

// Main admin overview. Anyone who isn't the platform owner just gets a 404.
export async function GET() {
  if (!(await getPlatformAdmin())) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const db = supabaseAdmin()
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString()
  // "Today" is the UTC day, which is what the cron jobs and timestamps use.
  const dayStart = new Date()
  dayStart.setUTCHours(0, 0, 0, 0)
  const head = { count: 'exact' as const, head: true }

  const [
    stores, newStores, storesToday, orders, products, customers, planRows, paid, recent, emails,
    failedEmails, unpaidOnline, todayList, reconcileRow,
  ] = await Promise.all([
    db.from('stores').select('id', head),
    db.from('stores').select('id', head).gte('created_at', weekAgo),
    db.from('stores').select('id', head).gte('created_at', dayStart.toISOString()),
    db.from('orders').select('id', head),
    db.from('products').select('id', head),
    db.from('store_customers').select('id', head),
    db.from('stores').select('plan, status, trial_ends_at').limit(5000),
    db.from('orders').select('total_price').eq('payment_status', 'paid').limit(50000),
    db.from('stores').select('id, store_name, subdomain, plan, created_at, owner_user_id').order('created_at', { ascending: false }).limit(8),
    ownerEmailMap(),
    // Failed notification emails are written to error_logs by lib/errorLog.ts
    db.from('error_logs').select('id', head).like('message', '[email]%').gte('created_at', weekAgo),
    db.from('orders').select('id', head).eq('payment_status', 'pending').in('payment_method', ['bkash_auto', 'nagad_auto']),
    db.from('stores').select('id, store_name, subdomain, plan, created_at').gte('created_at', dayStart.toISOString()).order('created_at', { ascending: false }).limit(20),
    db.from('platform_settings').select('value').eq('key', 'last_reconcile').maybeSingle(),
  ])

  const now = Date.now()
  const trialSettings = await loadTrialSettings()
  const trialLive = trialSettings.enabled && trialWindowActive(trialSettings)
  const plans = { free: 0, pro: 0, business: 0, trial: 0, suspended: 0 }
  for (const s of planRows.data ?? []) {
    if (s.plan === 'pro') plans.pro++
    else if (s.plan === 'business') plans.business++
    // Trial: 'all' covers every free store; 'new' uses each store's own end date.
    else if (trialLive && (trialSettings.mode === 'all' || (s.trial_ends_at && new Date(s.trial_ends_at).getTime() > now))) plans.trial++
    else plans.free++
    if (s.status === 'suspended') plans.suspended++
  }

  const reconcile = (reconcileRow.data?.value ?? null) as ReconcileRun | null

  return NextResponse.json({
    stores: stores.count ?? 0,
    newStores: newStores.count ?? 0,
    storesToday: storesToday.count ?? 0,
    users: emails.size,
    orders: orders.count ?? 0,
    products: products.count ?? 0,
    customers: customers.count ?? 0,
    failedEmails: failedEmails.count ?? 0,
    unpaidOnline: unpaidOnline.count ?? 0,
    paidSales: (paid.data ?? []).reduce((sum, o) => sum + (Number(o.total_price) || 0), 0),
    plans,
    lastReconcile: reconcile,
    storesCreatedToday: (todayList.data ?? []).map(s => ({
      id: s.id, name: s.store_name, subdomain: s.subdomain, plan: s.plan, createdAt: s.created_at,
    })),
    recent: (recent.data ?? []).map(s => ({ id: s.id, name: s.store_name, subdomain: s.subdomain, plan: s.plan, createdAt: s.created_at, owner: emails.get(s.owner_user_id) ?? '' })),
  })
}
