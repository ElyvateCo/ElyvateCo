// UddoktaPay: a payment gateway for bKash / Nagad / Rocket. The money goes
// straight to the platform owner's own wallet — UddoktaPay only confirms it.
//
// Two env vars turn it on (Vercel → Settings → Environment Variables):
//   UDDOKTAPAY_API_KEY   the API key from the UddoktaPay dashboard
//   UDDOKTAPAY_BASE_URL  https://sandbox.uddoktapay.com (test) or your own
//                        UddoktaPay dashboard address (live)
// Until both are set, the billing page explains that payments are not ready.
//
// Flow: checkout-v2 (we get a payment_url) -> customer pays -> UddoktaPay
// sends invoice_id back to our return URL and to our webhook -> we call
// verify-payment -> only then is the plan switched on.

function base(): string {
  return (process.env.UDDOKTAPAY_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '')
}

export function uddoktaConfigured(): boolean {
  return !!(process.env.UDDOKTAPAY_API_KEY && base())
}

export function uddoktaMissingMessage(): string {
  return 'Online payment is not set up yet. Add UDDOKTAPAY_API_KEY and UDDOKTAPAY_BASE_URL in Vercel, then redeploy.'
}

function headers() {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'RT-UDDOKTAPAY-API-KEY': process.env.UDDOKTAPAY_API_KEY || '',
  }
}

async function call(path: string, body: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(`${base()}${path}`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  const text = await res.text()
  let data: Record<string, unknown>
  try {
    data = JSON.parse(text) as Record<string, unknown>
  } catch {
    throw new Error(`UddoktaPay returned an unreadable answer (HTTP ${res.status})`)
  }
  if (!res.ok && data.status !== false && !data.message) {
    throw new Error(`UddoktaPay refused the request (HTTP ${res.status})`)
  }
  return data
}

export type ChargeInput = {
  fullName: string
  email: string
  amount: number
  orderId: string
  redirectUrl: string
  cancelUrl: string
  webhookUrl: string
}

export async function uddoktaCreateCharge(p: ChargeInput): Promise<{ paymentUrl: string }> {
  const data = await call('/api/checkout-v2', {
    full_name: p.fullName,
    email: p.email,
    amount: String(p.amount),
    currency: 'BDT',
    metadata: { order_id: p.orderId },
    redirect_url: p.redirectUrl,
    cancel_url: p.cancelUrl,
    webhook_url: p.webhookUrl,
    return_type: 'GET',
  })
  const url = data.payment_url || data.paymentUrl
  if (data.status === false || typeof url !== 'string' || !url) {
    throw new Error(String(data.message || 'UddoktaPay could not start the payment'))
  }
  return { paymentUrl: url as string }
}

export type VerifiedPayment = {
  invoiceId: string
  status: string
  completed: boolean
  amount: number
  transactionId: string | null
  senderNumber: string | null
  method: string | null
  orderId: string | null
}

export async function uddoktaVerify(invoiceId: string): Promise<VerifiedPayment> {
  // Newer docs use invoice_id; older servers use payment_id. Send both.
  const data = await call('/api/verify-payment', { invoice_id: invoiceId, payment_id: invoiceId })
  const meta = (data.metadata || {}) as Record<string, unknown>
  const status = String(data.status ?? data.payment_status ?? '')
  const rawAmount = data.amount ?? data.paid_amount ?? 0
  return {
    invoiceId: String(data.invoice_id ?? data.payment_id ?? invoiceId),
    status,
    completed: status.toUpperCase() === 'COMPLETED',
    amount: Number(rawAmount) || 0,
    transactionId: data.transaction_id ? String(data.transaction_id) : null,
    senderNumber: data.sender_number ? String(data.sender_number) : null,
    method: data.payment_method ? String(data.payment_method) : null,
    orderId: meta.order_id ? String(meta.order_id) : null,
  }
}
