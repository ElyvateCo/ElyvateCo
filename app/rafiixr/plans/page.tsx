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
    <div className="bg-surface-0 rounded-2xl shadow-card p-4">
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

type TrialMode = 'new' | 'all'
type TrialData = { enabled: boolean; days: number; start_at?: string | null; end_at?: string | null; mode?: TrialMode }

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
  const [mode, setMode] = useState<TrialMode>('new')
  const [days, setDays] = useState('14')
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [startIso, setStartIso] = useState<string | null>(null)
  const [endIso, setEndIso] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)

  function apply(t: TrialData) {
    setEnabled(t.enabled); setMode(t.mode === 'all' ? 'all' : 'new'); setDays(String(t.days))
    setStartIso(t.start_at ?? null); setEndIso(t.end_at ?? null)
    setStartAt(toInputDate(t.start_at ?? null)); setEndAt(toInputDate(t.end_at ?? null))
  }

  useEffect(() => {
    fetchJson('/api/rafiixr/settings').then(r => {
      const t = r.data.trial as TrialData | undefined
      if (r.ok && t) { apply(t); setReady(true) }
    })
  }, [])

  async function save(next: { enabled?: boolean; mode?: TrialMode; days?: string }) {
    setBusy(true)
    const modeBefore = mode
    const body: Record<string, unknown> = {
      enabled: next.enabled ?? enabled,
      mode: next.mode ?? mode,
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
    const modeChanged = next.mode !== undefined && next.mode !== modeBefore
    toast.success(
      next.enabled !== undefined
        ? next.enabled ? 'Free trial is ON' : 'Free trial is OFF'
        : modeChanged
          ? next.mode === 'all' ? 'Free trial now applies to all stores' : 'Free trial now applies to new stores only'
          : 'Trial settings saved',
    )
  }

  if (!ready) return null
  const now = Date.now()
  const startsLater = enabled && !!startIso && Date.parse(startIso) > now
  const ended = enabled && !!endIso && Date.parse(endIso) <= now
  const liveNow = enabled && !startsLater && !ended
  const fmt = (iso: string | null) => iso ? new Date(iso).toLocaleString() : ''
  const scope = mode === 'all' ? 'all stores (old and new)' : 'new stores only'
  return (
    <div className={`rounded-2xl shadow-card p-4 mb-5 border-2 ${liveNow ? 'bg-green-50 border-green-200' : enabled ? 'bg-amber-50 border-amber-200' : 'bg-surface-0 border-surface-200'}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold">
            Free trial · {enabled ? 'ON' : 'OFF'}
            {enabled && (startsLater ? ' · not started yet' : ended ? ' · window ended' : ' · live now')}
          </p>
          <p className="text-xs text-ink-secondary mt-0.5">
            {liveNow
              ? `Free trial is for ${scope}. Every store on trial has all Pro items. Turn it OFF to end the free trial for all stores at once.`
              : enabled
                ? 'The window is not live, so no store gets the free trial right now.'
                : 'Every store without a paid plan is on the free version (Pro items off). Turn it ON to start the free trial.'}
          </p>
          {startsLater && (
            <p className="text-xs font-semibold text-amber-800 mt-1">
              The window starts on {fmt(startIso)}. No store gets the free trial until then.
            </p>
          )}
          {ended && (
            <p className="text-xs font-semibold text-amber-800 mt-1">
              The window ended on {fmt(endIso)}. All free stores lost their trial and Pro items. Clear the end date or pick a later one to turn it back on.
            </p>
          )}
          {liveNow && (
            <p className="text-xs font-semibold text-green-800 mt-1">
              {mode === 'all'
                ? endIso
                  ? `All stores without a paid plan have Pro until ${fmt(endIso)}.`
                  : 'All stores without a paid plan have Pro until you turn this OFF.'
                : endIso
                  ? `New stores get Pro until ${fmt(endIso)}. Old stores keep the free version.`
                  : 'New stores get Pro until you turn this OFF. Old stores keep the free version.'}
            </p>
          )}
        </div>
        <button onClick={() => save({ enabled: !enabled })} disabled={busy}
          className={`shrink-0 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 ${enabled ? 'bg-surface-0 text-red-600 border border-red-200' : 'bg-brand-600 text-white'}`}>
          {enabled ? 'Turn OFF' : 'Turn ON'}
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
        <div>
          <label className="label">Trial for</label>
          <select className="input" value={mode} disabled={busy} onChange={e => {
            const next = e.target.value as TrialMode
            setMode(next)
            void save({ mode: next }) // apply at once — no separate save click needed
          }}>
            <option value="new">New stores only</option>
            <option value="all">All stores (old and new)</option>
          </select>
        </div>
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
        <button onClick={() => save({})} disabled={busy} className="btn-outline !px-4 !py-2.5 text-sm">Save settings</button>
        <p className="text-[11px] text-ink-muted">"Trial for" applies as soon as you pick it. Leave both dates empty to keep the trial on until you turn it OFF. "Days" is saved on each new store as its trial end date.</p>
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
