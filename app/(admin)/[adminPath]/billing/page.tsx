'use client'
import { useEffect, useState } from 'react'
import { Check, CreditCard, ShieldCheck, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import { fetchJson } from '@/lib/fetchJson'


type Plan = 'free' | 'pro' | 'business'
type Prices = { pro: number; business: number; pro_days: number; business_days: number }
type Order = { id: string; plan: string; days: number; amount: number; status: string; created_at: string; paid_at: string | null }

const money = (n: number) => `৳${Number(n).toLocaleString('en-BD', { maximumFractionDigits: 2 })}`
const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const PERKS: Record<'pro' | 'business', string[]> = {
  pro: [
    'Up to 500 products',
    'Automatic bKash & Nagad payments',
    'Premium themes and background videos',
    'Custom font for your storefront',
    'Rename your admin address',
  ],
  business: [
    'Unlimited products',
    'Everything in Pro',
    'Higher daily fraud-check limit',
    'Priority help on WhatsApp',
  ],
}

export default function BillingPage() {
  const [data, setData] = useState<{ plan: Plan; expiresAt: string | null; prices: Prices; configured: boolean; orders: Order[] } | null>(null)
  const [busy, setBusy] = useState<'pro' | 'business' | null>(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState<string | null>(null)

  useEffect(() => {
    setStatus(new URLSearchParams(window.location.search).get('status'))
  }, [])

  useEffect(() => {
    fetchJson('/api/billing').then(r => {
      if (r.ok) setData(r.data as unknown as typeof data)
      else setError(String(r.data.error || 'Could not load billing'))
    })
  }, [])

  async function pay(plan: 'pro' | 'business') {
    setBusy(plan)
    const r = await fetchJson('/api/billing/checkout', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan }),
    })
    setBusy(null)
    if (!r.ok) { toast.error(String(r.data.error || 'Could not start the payment')); return }
    window.location.assign(String(r.data.paymentUrl))
  }

  const planName = (p: Plan) => (p === 'business' ? 'Business' : p === 'pro' ? 'Pro' : 'Free')
  const active = data?.plan ?? 'free'
  const daysLeft = data?.expiresAt ? Math.ceil((new Date(data.expiresAt).getTime() - Date.now()) / 86400_000) : null

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-1">Billing</h1>
      <p className="text-sm text-ink-secondary mb-5">Your plan, its end date, and your payment history.</p>

      {status === 'paid' && (
        <div className="rounded-2xl bg-green-50 border border-green-200 text-green-800 p-4 text-sm mb-4">
          Payment received. Your plan is active now.
        </div>
      )}
      {status === 'failed' && (
        <div className="rounded-2xl bg-red-50 border border-red-200 text-red-700 p-4 text-sm mb-4">
          The payment was not completed. Nothing was charged. You can try again.
        </div>
      )}
      {status === 'cancelled' && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 p-4 text-sm mb-4">
          Payment cancelled. You can try again any time.
        </div>
      )}
      {error && <div className="rounded-2xl bg-red-50 border border-red-200 text-red-700 p-4 text-sm mb-4">{error}</div>}

      {!data ? (
        <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
      ) : (
        <>
          <div className="bg-surface-0 rounded-2xl shadow-card p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-muted">Current plan</p>
              <p className="font-display text-xl font-semibold">{planName(active)}</p>
              <p className="text-xs text-ink-secondary mt-0.5 flex items-center gap-1">
                <Clock size={12} />
                {active === 'free'
                  ? 'No end date'
                  : daysLeft !== null && daysLeft >= 0
                    ? `Ends on ${day(data.expiresAt as string)} (${daysLeft} day${daysLeft === 1 ? '' : 's'} left)`
                    : 'No end date'}
              </p>
            </div>
            {active !== 'free' && daysLeft !== null && daysLeft <= 7 && (
              <span className="text-xs font-semibold bg-amber-100 text-amber-800 px-3 py-1.5 rounded-full">Renew soon to keep your features</span>
            )}
          </div>

          {!data.configured && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 p-4 text-sm mb-5">
              Online payment is not switched on yet. Ask Elyvate support to finish the payment setup.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {(['pro', 'business'] as const).map(p => {
              const price = p === 'pro' ? data.prices.pro : data.prices.business
              const days = p === 'pro' ? data.prices.pro_days : data.prices.business_days
              const current = active === p
              return (
                <div key={p} className={`rounded-2xl p-5 border bg-surface-0 shadow-card ${p === 'business' ? 'border-brand-200' : 'border-surface-200'}`}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-semibold text-lg">{planName(p)}</p>
                    {current && <span className="text-[11px] font-semibold bg-green-100 text-green-700 px-2 py-1 rounded-full">Your plan</span>}
                  </div>
                  <p className="font-display text-3xl font-semibold mt-2">{money(price)}</p>
                  <p className="text-xs text-ink-secondary mb-3">for {days} days</p>
                  <ul className="space-y-2 text-sm text-ink-secondary">
                    {PERKS[p].map(item => (
                      <li key={item} className="flex items-start gap-2"><Check size={15} className="text-green-600 mt-0.5 shrink-0" />{item}</li>
                    ))}
                  </ul>
                  <button
                    onClick={() => pay(p)}
                    disabled={busy !== null || !data.configured}
                    className="btn-primary w-full mt-5 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    <CreditCard size={16} />
                    {busy === p ? 'Opening payment…' : current ? 'Add more days' : `Get ${planName(p)}`}
                  </button>
                </div>
              )
            })}
          </div>

          <p className="text-xs text-ink-secondary mt-4 flex items-start gap-2">
            <ShieldCheck size={14} className="mt-0.5 shrink-0" />
            Pay with bKash, Nagad or Rocket on UddoktaPay. The money goes straight to Elyvate. Your plan starts after the payment is confirmed. No card is needed and nothing renews by itself.
          </p>

          <h2 className="font-semibold mt-8 mb-3">Payment history</h2>
          {data.orders.length === 0 ? (
            <p className="text-sm text-ink-secondary">No payments yet.</p>
          ) : (
            <div className="bg-surface-0 rounded-2xl shadow-card divide-y divide-surface-200 overflow-hidden">
              {data.orders.map(o => (
                <div key={o.id} className="p-3.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{planName(o.plan as Plan)} · {o.days} days</p>
                    <p className="text-[11px] text-ink-muted">{day(o.created_at)}{o.paid_at ? ` · paid ${day(o.paid_at)}` : ''}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold">{money(o.amount)}</p>
                    <p className={`text-[11px] font-semibold ${o.status === 'paid' ? 'text-green-700' : o.status === 'pending' ? 'text-amber-700' : 'text-ink-muted'}`}>{o.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
