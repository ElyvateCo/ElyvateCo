import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { supabaseServer } from '@/lib/supabase-server'
import { getOwnedStore } from '@/lib/ownedStore'
import { loadPlanPrices, loadPaymentSettings } from '@/lib/platformSettings'
import { uddoktaConfigured, uddoktaCreateCharge, uddoktaMissingMessage } from '@/lib/billing/uddokta'
import { getRequestOrigin } from '@/lib/requestOrigin'
import { getIP, limits } from '@/lib/rateLimit'
import { hit } from '@/lib/rateLimitDb'

export const dynamic = 'force-dynamic'

// A merchant starts a paid plan. The price and length always come from the
// platform settings (main admin → Billing), never from the browser.
export async function POST(req: NextRequest) {
  const ip = getIP(req)
  if (!(await hit(`billing:${ip}`, 10, limits.checkout.windowMs / 1000))) {
    return NextResponse.json({ error: 'Too many requests. Please wait a few minutes.' }, { status: 429 })
  }

  const store = await getOwnedStore()
  if (!store) return NextResponse.json({ error: 'Please log in again' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const plan = body.plan === 'business' ? 'business' : body.plan === 'pro' ? 'pro' : null
  if (!plan) return NextResponse.json({ error: 'Choose Pro or Business' }, { status: 400 })
  // Paid plans are switched off in the main admin → Billing (coming soon).
  if (!(await loadPaymentSettings()).enabled) {
    return NextResponse.json({ error: 'Paid plans are coming soon. You can use Pro for free during the launch trial.' }, { status: 503 })
  }
  if (!uddoktaConfigured()) return NextResponse.json({ error: uddoktaMissingMessage() }, { status: 503 })

  const prices = await loadPlanPrices()
  const amount = plan === 'pro' ? prices.pro : prices.business
  const days = plan === 'pro' ? prices.pro_days : prices.business_days

  const { data: { user } } = await supabaseServer().auth.getUser()
  if (!user?.email) return NextResponse.json({ error: 'Your account has no email address' }, { status: 400 })

  const db = supabaseAdmin()
  const { data: order, error } = await db
    .from('plan_orders')
    .insert({ store_id: store.id, plan, days, amount, status: 'pending' })
    .select('id')
    .single()
  if (error) {
    return NextResponse.json(
      { error: /plan_orders/.test(error.message) ? 'Run supabase-migration-billing.sql first' : error.message },
      { status: 500 },
    )
  }

  const origin = getRequestOrigin(req)
  const adminPath = store.admin_path || 'admin'
  try {
    const { paymentUrl } = await uddoktaCreateCharge({
      fullName: store.store_name || user.email,
      email: user.email,
      amount,
      orderId: order.id,
      redirectUrl: `${origin}/api/billing/uddokta/return`,
      cancelUrl: `${origin}/${adminPath}/billing?status=cancelled`,
      webhookUrl: `${origin}/api/billing/uddokta/webhook`,
    })
    return NextResponse.json({ paymentUrl, amount, days })
  } catch (err) {
    await db.from('plan_orders').update({ status: 'failed' }).eq('id', order.id)
    console.error('UddoktaPay checkout failed:', err)
    return NextResponse.json({ error: 'We could not start the payment. Please try again in a moment.' }, { status: 502 })
  }
}
