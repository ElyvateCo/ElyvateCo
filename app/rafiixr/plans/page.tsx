'use client'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { fetchJson } from '@/lib/fetchJson'

type Plan = 'free' | 'pro' | 'business'
type Feature = {
  key: string; label: string; description: string; kind: 'flag' | 'limit'; enabled: boolean; min_plan: Plan
  free_limit: number | null; pro_limit: number | null; business_limit: number | null
}

const val = (n: number | null) => (n === null ? '' : String(n))

function FeatureCard({ f, onSaved }: { f: Feature; onSaved: () => void }) {
  const [enabled, setEnabled] = useState(f.enabled)
  const [minPlan, setMinPlan] = useState<Plan>(f.min_plan)
  const [free, setFree] = useState(val(f.free_limit))
  const [pro, setPro] = useState(val(f.pro_limit))
  const [business, setBusiness] = useState(val(f.business_limit))
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    const r = await fetchJson('/api/rafiixr/features', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: f.key, enabled, min_plan: minPlan, free_limit: free, pro_limit: pro, business_limit: business }),
    })
    setBusy(false)
    if (!r.ok) { toast.error(String(r.data.error || 'Could not save')); return }
    toast.success(`${f.label} saved`)
    onSaved()
  }

  return (
    <div className="bg-white rounded-2xl shadow-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{f.label}</p>
          <p className="text-xs text-ink-secondary mt-0.5">{f.description}</p>
        </div>
        {f.kind === 'flag' && (
          <label className="flex items-center gap-2 text-xs text-ink-secondary shrink-0">
            <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} />
            {enabled ? 'On' : 'Off for everyone'}
          </label>
        )}
      </div>

      {f.kind === 'flag' ? (
        <div className="mt-3">
          <label className="label">Included from</label>
          <select className="input max-w-xs" value={minPlan} onChange={e => setMinPlan(e.target.value as Plan)}>
            <option value="free">Free (every store)</option>
            <option value="pro">Pro and Business</option>
            <option value="business">Business only</option>
          </select>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 mt-3">
          {[['Free', free, setFree], ['Pro', pro, setPro], ['Business', business, setBusiness]].map(([label, v, set]) => (
            <div key={label as string}>
              <label className="label">{label as string}</label>
              <input className="input" type="number" min="0" inputMode="numeric" placeholder="Unlimited" value={v as string} onChange={e => (set as (x: string) => void)(e.target.value)} />
            </div>
          ))}
        </div>
      )}

      <button onClick={save} disabled={busy} className="btn-primary !px-5 !py-2 text-sm mt-4 disabled:opacity-60">{busy ? 'Saving…' : 'Save'}</button>
    </div>
  )
}

type TrialData = { enabled: boolean; days: number; start_at?: string | null; end_at?: string | null }

// Show the date in the owner's own time zone, not UTC.
function toInputDate(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

// A date input has no time or time zone. Send the owner's local start of day
// or end of day as a full time, so "ends today" really means the whole day.
function dateInputToIso(v: string, endOfDay: boolean): string | null {
  if (!v) return null
  const [y, m, d] = v.split('-').map(Number)
  if (!y || !m || !d) return null
  const dt = endOfDay ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d, 0, 0, 0, 0)
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString()
}

function TrialCard() {
  const [enabled, setEnabled] = useState(false)
  const [days, setDays] = useState('14')
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [startIso, setStartIso] = useState<string | null>(null)
  const [endIso, setEndIso] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)

  function apply(t: TrialData) {
    setEnabled(t.enabled); setDays(String(t.days))
    setStartIso(t.start_at ?? null); setEndIso(t.end_at ?? null)
    setStartAt(toInputDate(t.start_at ?? null)); setEndAt(toInputDate(t.end_at ?? null))
  }

  useEffect(() => {
    fetchJson('/api/rafiixr/settings').then(r => {
      const t = r.data.trial as TrialData | undefined
      if (r.ok && t) { apply(t); setReady(true) }
    })
  }, [])

  async function save(next: { enabled?: boolean; days?: string }) {
    setBusy(true)
    const body: Record<string, unknown> = {
      enabled: next.enabled ?? enabled,
      days: next.days ?? days,
      start_at: dateInputToIso(startAt, false),
      end_at: dateInputToIso(endAt, true),
    }
    const r = await fetchJson('/api/rafiixr/settings', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    setBusy(false)
    if (!r.ok) { toast.error(String(r.data.error || 'Could not save')); return }
    const t = r.data.trial as TrialData
    apply(t)
    toast.success(next.enabled !== undefined ? (next.enabled ? 'Free trial is ON' : 'Free trial is OFF') : 'Trial settings saved')
  }

  if (!ready) return null
  const now = Date.now()
  const startsLater = enabled && !!startIso && Date.parse(startIso) > now
  const ended = enabled && !!endIso && Date.parse(endIso) <= now
  const liveNow = enabled && !startsLater && !ended
  const fmt = (iso: string | null) => iso ? new Date(iso).toLocaleString() : ''
  return (
    <div className={`rounded-2xl shadow-card p-4 mb-5 border-2 ${liveNow ? 'bg-green-50 border-green-200' : enabled ? 'bg-amber-50 border-amber-200' : 'bg-white border-surface-200'}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold">
            Free trial · {enabled ? 'ON' : 'OFF'}
            {enabled && (startsLater ? ' · not started yet' : ended ? ' · window ended' : ' · live now')}
          </p>
          <p className="text-xs text-ink-secondary mt-0.5">
            {liveNow
              ? 'Every store without a paid plan (old and new) gets Pro features now. Turn it OFF to end the free trial for all stores at once.'
              : enabled
                ? 'The window is not live, so no store gets the free trial right now.'
                : 'Every store is without a free trial. Turn it ON to give the free trial to all stores at once.'}
          </p>
          {startsLater && (
            <p className="text-xs font-semibold text-amber-800 mt-1">
              The window starts on {fmt(startIso)}. No store gets the free trial until then.
            </p>
          )}
          {ended && (
            <p className="text-xs font-semibold text-amber-800 mt-1">
              The window ended on {fmt(endIso)}. All stores lost the free trial. Clear the end date or pick a later one to turn it back on.
            </p>
          )}
          {liveNow && (
            <p className="text-xs text-green-800 mt-1">
              {endIso
                ? `All stores without a paid plan have Pro until ${fmt(endIso)}.`
                : 'All stores without a paid plan have Pro until you turn this OFF.'}
            </p>
          )}
        </div>
        <button onClick={() => save({ enabled: !enabled })} disabled={busy}
          className={`shrink-0 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 ${enabled ? 'bg-white text-red-600 border border-red-200' : 'bg-brand-600 text-white'}`}>
          {enabled ? 'Turn OFF' : 'Turn ON'}
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
        <div>
          <label className="label">Trial length (days)</label>
          <input className="input" type="number" min="1" max="365" value={days} onChange={e => setDays(e.target.value)} />
        </div>
        <div>
          <label className="label">Start date (optional)</label>
          <input className="input" type="date" value={startAt} onChange={e => setStartAt(e.target.value)} />
        </div>
        <div>
          <label className="label">End date (optional)</label>
          <input className="input" type="date" value={endAt} onChange={e => setEndAt(e.target.value)} />
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button onClick={() => save({})} disabled={busy} className="btn-outline !px-4 !py-2.5 text-sm">Save dates</button>
        <p className="text-[11px] text-ink-muted">Leave both empty to keep the trial on until you turn it OFF. Set dates for a fixed launch window. "Days" is saved on each new store as its trial end date.</p>
      </div>
    </div>
  )
}

// Locks every Pro item on stores that have no paid plan and no active trial.
// Saved themes and settings are kept, so paying turns them back on.
function ProLockCard() {
  const [enabled, setEnabled] = useState(false)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchJson('/api/rafiixr/settings').then(r => {
      const l = r.data.lock as { enabled: boolean } | undefined
      if (r.ok && l) { setEnabled(l.enabled); setReady(true) }
    })
  }, [])

  async function toggle() {
    setBusy(true)
    const r = await fetchJson('/api/rafiixr/settings', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proLock: !enabled }),
    })
    setBusy(false)
    if (!r.ok) { toast.error(String(r.data.error || 'Could not save')); return }
    const l = r.data.lock as { enabled: boolean } | undefined
    const next = l?.enabled ?? !enabled
    setEnabled(next)
    toast.success(next ? 'Pro lock is ON' : 'Pro lock is OFF')
  }

  if (!ready) return null
  return (
    <div className={`rounded-2xl shadow-card p-4 mb-5 border-2 ${enabled ? 'bg-amber-50 border-amber-200' : 'bg-white border-surface-200'}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Lock Pro items for unpaid stores · {enabled ? 'ON' : 'OFF'}</p>
          <p className="text-xs text-ink-secondary mt-0.5">
            {enabled
              ? 'Stores on Free (no paid plan, no active trial) show the Classic theme, no background video, no custom font and no online payments. Saved choices come back after they pay.'
              : 'Stores keep every Pro item after a trial or paid plan ends. Turn this ON before you end the trial.'}
          </p>
        </div>
        <button onClick={toggle} disabled={busy}
          className={`shrink-0 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 ${enabled ? 'bg-white text-red-600 border border-red-200' : 'bg-brand-600 text-white'}`}>
          {enabled ? 'Turn OFF' : 'Turn ON'}
        </button>
      </div>
    </div>
  )
}

export default function PlansPage() {
  const [features, setFeatures] = useState<Feature[]>([])
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    fetchJson('/api/rafiixr/features').then(r => {
      if (r.ok && Array.isArray(r.data)) setFeatures(r.data as unknown as Feature[])
      setLoading(false)
    })
  }, [version])

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-1">Plans &amp; features</h1>
      <p className="text-sm text-ink-secondary mb-5">
        Choose what each plan gets. Changes apply to every store within seconds. Leave a limit empty for unlimited.
      </p>
      <TrialCard />
      <ProLockCard />
      {loading ? (
        <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
      ) : (
        <div className="space-y-3">
          {features.map(f => <FeatureCard key={`${f.key}-${version}`} f={f} onSaved={() => setVersion(v => v + 1)} />)}
        </div>
      )}
    </div>
  )
}
