'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatPrice } from '@/lib/money'
import { fetchJson } from '@/lib/fetchJson'
import { AlertTriangle, RefreshCw } from 'lucide-react'

type DayStore = { id: string; name: string; subdomain: string; plan: string; createdAt: string }

type Overview = {
  stores: number; newStores: number; storesToday: number; users: number; orders: number; products: number; customers: number; paidSales: number
  failedEmails: number; unpaidOnline: number
  plans: { free: number; pro: number; business: number; trial: number; suspended: number }
  lastReconcile: { checked?: number; paid?: number; cancelled?: number; needsReview?: number; skipped?: number; at?: string } | null
  storesCreatedToday: DayStore[]
  recent: { id: string; name: string; subdomain: string; plan: string; createdAt: string; owner: string }[]
}

function Stat({ label, value, hint, tone }: { label: string; value: string | number; hint?: string; tone?: 'warn' }) {
  return (
    <div className="bg-surface-0 rounded-2xl shadow-card p-4">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${tone === 'warn' ? 'text-amber-600' : 'text-ink-primary'}`}>{value}</p>
      {hint && <p className="text-[11px] text-ink-muted mt-0.5">{hint}</p>}
    </div>
  )
}

function ago(iso?: string): string {
  if (!iso) return 'never'
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.round(hours / 24)} d ago`
}

export default function Overview() {
  const [d, setD] = useState<Overview | null>(null)
  const [err, setErr] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  function load() {
    setRefreshing(true)
    fetchJson('/api/rafiixr/overview')
      .then(r => (r.ok ? setD(r.data as unknown as Overview) : setErr(String(r.data.error || 'Could not load'))))
      .finally(() => setRefreshing(false))
  }

  useEffect(load, [])

  if (err) return <p className="text-sm text-red-600">{err}</p>
  if (!d) return <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />

  const r = d.lastReconcile

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h1 className="font-display text-2xl font-semibold">Overview</h1>
        <button onClick={load} disabled={refreshing} className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink-primary disabled:opacity-50">
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Things that need attention today */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Stores today" value={d.storesToday} hint="created since midnight UTC" />
        <Stat label="Unpaid online orders" value={d.unpaidOnline} hint="bKash / Nagad, still pending" tone={d.unpaidOnline > 0 ? 'warn' : undefined} />
        <Stat label="Failed emails" value={d.failedEmails} hint="last 7 days" tone={d.failedEmails > 0 ? 'warn' : undefined} />
        <Stat label="Stores" value={d.stores} hint={`${d.newStores} new this week`} />
      </div>

      {/* Last payment reconcile */}
      <h2 className="font-semibold mb-2">Payment reconcile</h2>
      <div className="bg-surface-0 rounded-2xl shadow-card p-4 mb-6">
        {!r ? (
          <p className="text-sm text-ink-muted">
            No run recorded yet. The job runs daily at 03:00 UTC and records its result here after the first run.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
              <span className="font-medium">{r.checked ?? 0} checked</span>
              <span className="text-green-700">{r.paid ?? 0} paid</span>
              <span className="text-ink-secondary">{r.cancelled ?? 0} cancelled</span>
              <span className="text-ink-secondary">{r.skipped ?? 0} skipped</span>
              {(r.needsReview ?? 0) > 0 && (
                <span className="text-amber-600 inline-flex items-center gap-1">
                  <AlertTriangle size={13} /> {r.needsReview} need review
                </span>
              )}
            </div>
            <p className="text-xs text-ink-muted mt-1.5">Last run {ago(r.at)}</p>
          </>
        )}
        {(r?.needsReview ?? 0) > 0 && (
          <p className="text-xs text-amber-700 mt-2">
            A payment arrived for an unexpected amount. Check those orders in Supabase → orders where payment_status is pending.
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Accounts" value={d.users} />
        <Stat label="Orders" value={d.orders} />
        <Stat label="Paid sales" value={formatPrice(d.paidSales)} hint="all stores" />
        <Stat label="Products" value={d.products} />
      </div>

      <h2 className="font-semibold mb-2">Plans</h2>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <Stat label="Free" value={d.plans.free} />
        <Stat label="On trial" value={d.plans.trial} />
        <Stat label="Pro" value={d.plans.pro} />
        <Stat label="Business" value={d.plans.business} />
        <Stat label="Suspended" value={d.plans.suspended} />
      </div>

      <h2 className="font-semibold mb-2">Stores created today</h2>
      <div className="space-y-2 mb-6">
        {d.storesCreatedToday.length === 0 ? (
          <p className="text-sm text-ink-muted bg-surface-0 rounded-2xl shadow-card p-4">No new stores since midnight UTC.</p>
        ) : (
          d.storesCreatedToday.map(s => (
            <Link
              key={s.id}
              href="/rafiixr/stores"
              className="bg-surface-0 rounded-2xl shadow-card p-3 flex items-center justify-between gap-3 hover:shadow-md transition-shadow"
            >
              <div className="min-w-0">
                <p className="font-medium text-sm truncate">{s.name} <span className="text-ink-muted font-normal">· {s.subdomain}</span></p>
                <p className="text-xs text-ink-muted">{new Date(s.createdAt).toLocaleTimeString()}</p>
              </div>
              <p className="text-xs font-semibold capitalize shrink-0">{s.plan}</p>
            </Link>
          ))
        )}
      </div>

      <h2 className="font-semibold mb-2">Newest stores</h2>
      <div className="space-y-2">
        {d.recent.map(s => (
          <div key={s.id} className="bg-surface-0 rounded-2xl shadow-card p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-sm truncate">{s.name} <span className="text-ink-muted font-normal">· {s.subdomain}</span></p>
              <p className="text-xs text-ink-muted truncate">{s.owner || 'no email'}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs font-semibold capitalize">{s.plan}</p>
              <p className="text-[11px] text-ink-muted">{new Date(s.createdAt).toLocaleDateString()}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
