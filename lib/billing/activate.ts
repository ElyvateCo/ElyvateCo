import { supabaseAdmin } from '@/lib/supabase'
import type { VerifiedPayment } from '@/lib/billing/uddokta'

export type ActivateResult = { ok: boolean; message: string; storeId?: string }

// Turns a verified UddoktaPay payment into an active paid plan.
// Safe to call more than once for the same order (return URL + webhook):
// only the first call changes the store, every later call does nothing.
export async function activatePlanOrder(orderId: string, payment: VerifiedPayment): Promise<ActivateResult> {
  const db = supabaseAdmin()

  const { data: order, error } = await db
    .from('plan_orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle()
  if (error) return { ok: false, message: 'Run supabase-migration-billing.sql first' }
  if (!order) return { ok: false, message: 'Payment order not found' }
  if (order.status === 'paid') return { ok: true, message: 'Already paid', storeId: order.store_id }
  if (order.status !== 'pending') return { ok: false, message: `This payment is ${order.status}`, storeId: order.store_id }

  if (!payment.completed) {
    return { ok: false, message: `Payment is not complete (${payment.status || 'unknown'})`, storeId: order.store_id }
  }
  // Never switch a plan on for less money than the order asked for.
  if (payment.amount + 0.5 < Number(order.amount)) {
    return { ok: false, message: 'The paid amount is lower than the plan price', storeId: order.store_id }
  }

  // Claim the order first — this is what makes two parallel calls safe.
  const { data: claimed, error: claimError } = await db
    .from('plan_orders')
    .update({
      status: 'paid',
      invoice_id: payment.invoiceId,
      transaction_id: payment.transactionId,
      sender_number: payment.senderNumber,
      payment_method: payment.method,
      paid_at: new Date().toISOString(),
    })
    .eq('id', order.id)
    .eq('status', 'pending')
    .select('id')
  if (claimError) return { ok: false, message: claimError.message }
  if (!claimed || claimed.length === 0) return { ok: true, message: 'Already paid', storeId: order.store_id }

  const { data: store } = await db
    .from('stores')
    .select('id, plan, plan_expires_at, store_name')
    .eq('id', order.store_id)
    .maybeSingle()
  if (!store) return { ok: false, message: 'Store not found' }

  // Renewing the same plan adds the days to the days left. Buying a different
  // plan starts from today.
  const now = Date.now()
  const currentEnd = store.plan_expires_at ? new Date(store.plan_expires_at).getTime() : 0
  const samePlan = store.plan === order.plan && currentEnd > now
  const from = samePlan ? currentEnd : now
  const expiresAt = new Date(from + Number(order.days) * 86400_000).toISOString()

  const { error: storeError } = await db
    .from('stores')
    .update({ plan: order.plan, plan_expires_at: expiresAt, trial_ends_at: null })
    .eq('id', store.id)
  if (storeError) {
    // Give the order back so a retry can try again
    await db.from('plan_orders').update({ status: 'pending' }).eq('id', order.id)
    return { ok: false, message: storeError.message }
  }

  await db.from('plan_events').insert({
    store_id: store.id,
    plan: order.plan,
    days: order.days,
    amount: order.amount,
    kind: 'payment',
    invoice_id: payment.invoiceId,
    note: `Paid with UddoktaPay${payment.transactionId ? ` · ${payment.transactionId}` : ''}`,
  }).then(() => null, () => null)

  try {
    await db.from('notifications').insert({
      store_id: store.id,
      type: 'broadcast',
      title: `${order.plan === 'business' ? 'Business' : 'Pro'} plan is active`,
      message: `Your payment was received. Your ${order.plan === 'business' ? 'Business' : 'Pro'} plan is active until ${new Date(expiresAt).toLocaleDateString()}.`,
      link: 'billing',
    })
  } catch { /* notifications are optional */ }

  return { ok: true, message: 'Plan activated', storeId: store.id }
}
