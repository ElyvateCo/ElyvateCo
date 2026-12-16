import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getOwnedStore } from '@/lib/ownedStore'
import { loadPlanPrices, loadTrialSettings, trialWindowActive, loadPaymentSettings } from '@/lib/platformSettings'
import { uddoktaConfigured } from '@/lib/billing/uddokta'

export const dynamic = 'force-dynamic'

// What the merchant's Billing page shows: current plan, when it ends, the
// prices set in /rafiixr, and the store's own payment history.
export async function GET() {
  const store = await getOwnedStore()
  if (!store) return NextResponse.json({ error: 'Please log in again' }, { status: 401 })

  const db = supabaseAdmin()
  const [{ data: row }, prices, trial, payment, { data: orders }] = await Promise.all([
    db.from('stores').select('plan, plan_expires_at, trial_ends_at').eq('id', store.id).maybeSingle(),
    loadPlanPrices(),
    loadTrialSettings(),
    loadPaymentSettings(),
    db.from('plan_orders')
      .select('id, plan, days, amount, status, created_at, paid_at')
      .eq('store_id', store.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  const plan = row?.plan === 'business' ? 'business' : row?.plan === 'pro' ? 'pro' : 'free'
  const expiresAt = row?.plan_expires_at ?? null
  const expired = !!expiresAt && new Date(expiresAt).getTime() <= Date.now()

  // The master trial switch is global: every free store is on Pro trial
  // while it is live. Its end date is the window's end date (if set).
  const trialEndsAt = trial.end_at ?? row?.trial_ends_at ?? null
  const trialActive = trial.enabled && trialWindowActive(trial) && (expired ? 'free' : plan) === 'free'

  return NextResponse.json({
    plan: expired ? 'free' : plan,
    expiresAt,
    trialEndsAt,
    trialActive,
    prices,
    configured: uddoktaConfigured(),
    // false = paid plans are "coming soon": the page shows the coming-soon view
    paymentsOpen: payment.enabled,
    orders: orders ?? [],
  })
}
