import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { uddoktaConfigured, uddoktaVerify } from '@/lib/billing/uddokta'
import { activatePlanOrder } from '@/lib/billing/activate'
import { getRequestOrigin } from '@/lib/requestOrigin'

export const dynamic = 'force-dynamic'

// UddoktaPay sends the customer back here with ?invoice_id=...
// We ask UddoktaPay directly whether the payment is real (never trust the
// URL), switch the plan on, then send the merchant to their Billing page.
export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req)
  const invoiceId = (req.nextUrl.searchParams.get('invoice_id') || req.nextUrl.searchParams.get('payment_id') || '').trim()

  if (!invoiceId || !uddoktaConfigured()) {
    return NextResponse.redirect(`${origin}/admin/billing?status=failed`)
  }

  const db = supabaseAdmin()
  let status = 'failed'
  let adminPath = 'admin'
  let storeId: string | null = null

  try {
    const payment = await uddoktaVerify(invoiceId)

    let orderId = payment.orderId
    if (!orderId) {
      // Older UddoktaPay answers carry no metadata: match the saved invoice.
      const { data } = await db.from('plan_orders').select('id').eq('invoice_id', invoiceId).maybeSingle()
      orderId = data?.id ?? null
    }

    if (orderId) {
      const result = await activatePlanOrder(orderId, payment)
      if (result.ok) status = 'paid'
      const { data: order } = await db.from('plan_orders').select('store_id').eq('id', orderId).maybeSingle()
      storeId = (result.storeId ?? order?.store_id) ?? null
    }
  } catch (err) {
    console.error('UddoktaPay return check failed:', err)
  }

  if (storeId) {
    const { data: store } = await db.from('stores').select('admin_path').eq('id', storeId).maybeSingle()
    if (store?.admin_path) adminPath = store.admin_path
  }

  return NextResponse.redirect(`${origin}/${adminPath}/billing?status=${status}`)
}
