import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPlatformAdmin } from '@/lib/platformAdmin'
import { loadPlanPrices, clearPlanPricesCache, DEFAULT_PRICES } from '@/lib/platformSettings'
import { uddoktaConfigured } from '@/lib/billing/uddokta'

export const dynamic = 'force-dynamic'
const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 })

// Prices of Pro and Business, plus every payment merchants made.
export async function GET() {
  if (!(await getPlatformAdmin())) return notFound()
  const db = supabaseAdmin()

  const [{ data: orders }, prices] = await Promise.all([
    db.from('plan_orders')
      .select('id, store_id, plan, days, amount, status, invoice_id, transaction_id, sender_number, created_at, paid_at, stores:store_id (store_name, subdomain)')
      .order('created_at', { ascending: false })
      .limit(100),
    loadPlanPrices(true),
  ])

  const rows = (orders ?? []) as unknown as {
    id: string; plan: string; days: number; amount: number | string; status: string
    created_at: string; paid_at: string | null; transaction_id: string | null; sender_number: string | null
    stores?: { store_name?: string; subdomain?: string } | null
  }[]

  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const earnedThisMonth = rows
    .filter(o => o.status === 'paid' && o.paid_at && new Date(o.paid_at) >= monthStart)
    .reduce((sum, o) => sum + Number(o.amount), 0)

  return NextResponse.json({
    prices,
    configured: uddoktaConfigured(),
    orders: rows.map(o => ({
      id: o.id,
      plan: o.plan,
      days: o.days,
      amount: Number(o.amount),
      status: o.status,
      store: o.stores?.store_name ?? '',
      subdomain: o.stores?.subdomain ?? '',
      transactionId: o.transaction_id,
      senderNumber: o.sender_number,
      createdAt: o.created_at,
      paidAt: o.paid_at,
    })),
    earnedThisMonth,
    paidCount: rows.filter(o => o.status === 'paid').length,
  })
}

// Change the price and length of each paid plan. New payments use these
// values immediately — a payment already started keeps its old price.
export async function PUT(req: NextRequest) {
  if (!(await getPlatformAdmin())) return notFound()
  const body = await req.json().catch(() => ({}))

  const amount = (v: unknown, fallback: number) => {
    const n = Number(v)
    return Number.isFinite(n) && n >= 1 && n <= 1_000_000 ? Math.round(n * 100) / 100 : fallback
  }
  const days = (v: unknown, fallback: number) => {
    const n = Number(v)
    return Number.isInteger(n) && n >= 1 && n <= 3650 ? n : fallback
  }

  const next = {
    pro: amount(body.pro, DEFAULT_PRICES.pro),
    business: amount(body.business, DEFAULT_PRICES.business),
    pro_days: days(body.pro_days, DEFAULT_PRICES.pro_days),
    business_days: days(body.business_days, DEFAULT_PRICES.business_days),
  }

  const { error } = await supabaseAdmin().from('platform_settings').upsert(
    { key: 'plan_prices', value: next, updated_at: new Date().toISOString() },
    { onConflict: 'key' },
  )
  if (error) {
    return NextResponse.json(
      { error: /platform_settings/.test(error.message) ? 'Run supabase-migration-round3.sql and supabase-migration-billing.sql first' : error.message },
      { status: 500 },
    )
  }
  clearPlanPricesCache()
  return NextResponse.json({ ok: true, prices: next })
}
