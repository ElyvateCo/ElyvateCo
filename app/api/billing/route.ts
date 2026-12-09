import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getOwnedStore } from '@/lib/ownedStore'
import { loadPlanPrices } from '@/lib/platformSettings'
import { uddoktaConfigured } from '@/lib/billing/uddokta'

export const dynamic = 'force-dynamic'

// What the merchant's Billing page shows: current plan, when it ends, the
// prices set in /rafiixr, and the store's own payment history.
export async function GET() {
  const store = await getOwnedStore()
  if (!store) return NextResponse.json({ error: 'Please log in again' }, { status: 401 })

  const db = supabaseAdmin()
  const [{ data: row }, prices, { data: orders }] = await Promise.all([
    db.from('stores').select('plan, plan_expires_at, trial_ends_at').eq('id', store.id).maybeSingle(),
    loadPlanPrices(),
    db.from('plan_orders')
      .select('id, plan, days, amount, status, created_at, paid_at')
      .eq('store_id', store.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  const plan = row?.plan === 'business' ? 'business' : row?.plan === 'pro' ? 'pro' : 'free'
  const expiresAt = row?.plan_expires_at ?? null
  const expired = !!expiresAt && new Date(expiresAt).getTime() <= Date.now()

  return NextResponse.json({
    plan: expired ? 'free' : plan,
    expiresAt,
    trialEndsAt: row?.trial_ends_at ?? null,
    prices,
    configured: uddoktaConfigured(),
    orders: orders ?? [],
  })
}
