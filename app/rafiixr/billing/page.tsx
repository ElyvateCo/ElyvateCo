'use client'
import { useEffect, useState } from 'react'
import { Wallet } from 'lucide-react'
import toast from 'react-hot-toast'
import { fetchJson } from '@/lib/fetchJson'

type Prices = { pro: number; business: number; pro_days: number; business_days: number }
type Order = {
  id: string; plan: string; days: number; amount: number; status: string
  store: string; subdomain: string; transactionId: string | null; senderNumber: string | null
  createdAt: string; paidAt: string | null
}

const money = (n: number) => `৳${Number(n).toLocaleString('en-BD', { maximumFractionDigits: 2 })}`

export default function BillingPage() {
  const [prices, setPrices] = useState<Prices | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [configured, setConfigured] = useState(false)
  const [earned, setEarned] = useState(0)
  const [paidCount, setPaidCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const [paymentsOpen, setPaymentsOpen] = useState(false)
  const [paymentsReady, setPaymentsReady] = useState(false)
  const [payBusy, setPayBusy] = useState(false)

  function load() {
    fetchJson('/api/rafiixr/billing').then(r => {
      if (!r.ok) return
      setPrices(r.data.prices as unknown as Prices)
      setOrders((r.data.orders as unknown as Order[]) ?? [])
      setConfigured(r.data.configured === true)
      setEarned(Number(r.data.earnedThisMonth) || 0)
      setPaidCount(Number(r.data.paidCount) || 0)
    })
  }
  useEffect(() => {
    load()
    fetchJson('/api/rafiixr/settings').then(r => {
      const p = r.data.payments as { enabled: boolean } | undefined
      if (r.ok && p) { setPaymentsOpen(p.enabled); setPaymentsReady(true) }
    })
  }, [])

  async function togglePayments() {
    setPayBusy(true)
    const r = await fetchJson('/api/rafiixr/settings', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentsOpen: !paymentsOpen }),
    })
    setPayBusy(false)
    if (!r.ok) { toast.error(String(r.data.error || 'Could not save')); return }
    const p = r.data.payments as { enabled: boolean } | undefined
    const next = p?.enabled ?? !paymentsOpen
    setPaymentsOpen(next)
    toast.success(next ? 'Paid plans are OPEN' : 'Paid plans are set to coming soon')
  }

  async function save() {
    if (!prices) return
    setBusy(true)
    const r = await fetchJson('/api/rafiixr/billing', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(prices),
    })
    setBusy(false)
    if (!r.ok) { toast.error(String(r.data.error || 'Could not save')); return }
    toast.success('Plan prices saved')
    load()
  }

  const field = (key: keyof Prices, label: string, hint: string) => (
    <div>
      <label className="label">{label}</label>
      <input
        className="input" type="number" min="1" inputMode="decimal"
        value={prices ? String(prices[key]) : ''}
        onChange={e => setPrices(p => (p ? { ...p, [key]: Number(e.target.value) } : p))}
      />
      <p className="text-[11px] text-ink-muted mt-1">{hint}</p>
    </div>
  )

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-1">Billing</h1>
      <p className="text-sm text-ink-secondary mb-5">Set the price of each paid plan and see what merchants paid.</p>

      {paymentsReady && (
        <div className={`rounded-2xl p-4 mb-5 border-2 ${paymentsOpen ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold">Paid plans · {paymentsOpen ? 'OPEN' : 'COMING SOON'}</p>
              <p className="text-xs mt-1 text-ink-secondary">
                {paymentsOpen
                  ? 'Merchants see the plan cards and can pay. This still needs UddoktaPay to be connected below.'
                  : 'Merchants see an attractive "Pro is coming soon" page in their Billing tab. They can use Pro free during the trial. No payment can start.'}
              </p>
            </div>
            <button onClick={togglePayments} disabled={payBusy}
              className={`shrink-0 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 ${paymentsOpen ? 'bg-surface-0 text-red-600 border border-red-200' : 'bg-brand-600 text-white'}`}>
              {paymentsOpen ? 'Switch to coming soon' : 'Open paid plans'}
            </button>
          </div>
        </div>
      )}

      <div className={`rounded-2xl p-4 mb-5 border ${configured ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
        <p className="font-semibold text-sm flex items-center gap-2"><Wallet size={16} /> UddoktaPay is {configured ? 'connected' : 'not connected'}</p>
        <p className="text-xs mt-1 text-ink-secondary">
          {configured
            ? 'Merchants can pay with bKash, Nagad and Rocket. Money goes to your own UddoktaPay wallet.'
            : 'Add UDDOKTAPAY_API_KEY and UDDOKTAPAY_BASE_URL in Vercel, then redeploy. Until then the Pay buttons stay off.'}
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-surface-0 rounded-2xl shadow-card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="font-semibold">Pro plan</p>
            <span className="text-xs text-ink-muted">{prices ? money(prices.pro) : '—'}</span>
          </div>
          {field('pro', 'Price (BDT)', 'What a merchant pays for Pro.')}
          <div className="mt-3">{field('pro_days', 'Days included', 'How long one Pro payment lasts, e.g. 30.')}</div>
        </div>
        <div className="bg-surface-0 rounded-2xl shadow-card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="font-semibold">Business plan</p>
            <span className="text-xs text-ink-muted">{prices ? money(prices.business) : '—'}</span>
          </div>
          {field('business', 'Price (BDT)', 'What a merchant pays for Business.')}
          <div className="mt-3">{field('business_days', 'Days included', 'How long one Business payment lasts, e.g. 30.')}</div>
        </div>
      </div>

      <button onClick={save} disabled={busy || !prices} className="btn-primary mt-4 !px-5 !py-2.5 text-sm disabled:opacity-60">
        {busy ? 'Saving…' : 'Save prices'}
      </button>
      <p className="text-[11px] text-ink-muted mt-2">A payment that already started keeps its old price. The new price applies to the next payment.</p>

      <div className="grid grid-cols-2 gap-3 mt-6">
        <div className="bg-surface-0 rounded-2xl shadow-card p-4">
          <p className="text-xs text-ink-muted">Earned this month</p>
          <p className="font-display text-2xl font-semibold mt-1">{money(earned)}</p>
        </div>
        <div className="bg-surface-0 rounded-2xl shadow-card p-4">
          <p className="text-xs text-ink-muted">Paid subscriptions</p>
          <p className="font-display text-2xl font-semibold mt-1">{paidCount}</p>
        </div>
      </div>

      <h2 className="font-semibold mt-7 mb-3">Recent payments</h2>
      {orders.length === 0 ? (
        <p className="text-sm text-ink-secondary">No payments yet.</p>
      ) : (
        <div className="bg-surface-0 rounded-2xl shadow-card divide-y divide-surface-200 overflow-hidden">
          {orders.map(o => (
            <div key={o.id} className="p-3.5 flex items-center justify-between gap-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium truncate">{o.store || 'Store'} <span className="text-ink-muted font-normal">· {o.plan} {o.days}d</span></p>
                <p className="text-[11px] text-ink-muted truncate">
                  {new Date(o.createdAt).toLocaleString()}
                  {o.transactionId ? ` · ${o.transactionId}` : ''}
                  {o.senderNumber ? ` · ${o.senderNumber}` : ''}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-semibold">{money(o.amount)}</p>
                <p className={`text-[11px] font-semibold ${o.status === 'paid' ? 'text-green-700' : o.status === 'pending' ? 'text-amber-700' : 'text-ink-muted'}`}>{o.status}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
