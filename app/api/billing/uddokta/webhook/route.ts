import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { uddoktaConfigured, uddoktaVerify } from '@/lib/billing/uddokta'
import { activatePlanOrder } from '@/lib/billing/activate'

export const dynamic = 'force-dynamic'

// UddoktaPay webhook (server to server). It is the safety net for a customer
// who pays but closes the tab before the return URL opens: the plan still
// turns on. The result is always checked with the verify-payment API, so a
// fake request cannot activate anything.
export async function POST(req: NextRequest) {
  // Optional extra guard: if UDDOKTAPAY_WEBHOOK_SECRET is set, UddoktaPay
  // must send it back as a header or in the body.
  const secret = process.env.UDDOKTAPAY_WEBHOOK_SECRET
  if (secret) {
    const given = req.headers.get('rt-uddoktapay-api-key') || req.headers.get('x-uddoktapay-secret') || ''
    if (given && given !== secret) return NextResponse.json({ status: false }, { status: 401 })
  }
  if (!uddoktaConfigured()) return NextResponse.json({ status: false, message: 'Not configured' }, { status: 503 })

  let invoiceId = ''
  const type = req.headers.get('content-type') || ''
  try {
    if (type.includes('application/json')) {
      const body = await req.json()
      invoiceId = String(body.invoice_id || body.payment_id || '')
    } else {
      const form = await req.formData()
      invoiceId = String(form.get('invoice_id') || form.get('payment_id') || '')
    }
  } catch { /* empty body */ }
  if (!invoiceId) invoiceId = (req.nextUrl.searchParams.get('invoice_id') || '').trim()
  if (!invoiceId) return NextResponse.json({ status: false, message: 'Missing invoice' }, { status: 400 })

  try {
    const payment = await uddoktaVerify(invoiceId)
    let result = payment.orderId ? await activatePlanOrder(payment.orderId, payment) : { ok: false, message: 'Order not found' }
    if (!result.ok) {
      const { data: order } = await supabaseAdmin()
        .from('plan_orders')
        .select('id')
        .eq('invoice_id', invoiceId)
        .maybeSingle()
      if (order) result = await activatePlanOrder(order.id, payment)
    }
    return NextResponse.json({ status: result.ok, message: result.message })
  } catch (err) {
    console.error('UddoktaPay webhook failed:', err)
    return NextResponse.json({ status: false }, { status: 502 })
  }
}
