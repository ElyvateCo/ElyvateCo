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

  // Trial follows the mode set in the main admin: 'all' applies to every
  // free store; 'new' uses the store's own trial end date. OFF = no trial.
  const trialLive = trial.enabled && trialWindowActive(trial)
  const trialOwnEnd = row?.trial_ends_at ?? null
  const ownTrialActive = !!trialOwnEnd && new Date(trialOwnEnd).getTime() > Date.now()
  const trialActive = trialLive && (expired ? 'free' : plan) === 'free' && (trial.mode === 'all' || ownTrialActive)
  const trialEndsAt = trial.mode === 'all' ? (trial.end_at ?? trialOwnEnd) : (trialOwnEnd ?? trial.end_at)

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
