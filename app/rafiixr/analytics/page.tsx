'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BarChart3, RefreshCw } from 'lucide-react'
import { fetchJson } from '@/lib/fetchJson'

type Data = {
  totals: { today: number; week: number; prevWeek: number; month: number }
  series: { day: string; views: number }[]
  topStores: { id: string; name: string; views: number }[]
  platformViews: number
  topPages: { path: string; views: number }[]
  devices: { mobile: number; desktop: number }
  error?: string
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="bg-surface-0 rounded-2xl shadow-card p-4">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {hint && <p className="text-[11px] text-ink-muted mt-0.5">{hint}</p>}
    </div>
  )
}

function change(now: number, before: number): string {
  if (!before) return now ? 'new' : '—'
  const pct = Math.round(((now - before) / before) * 100)
  return `${pct > 0 ? '+' : ''}${pct}% vs the week before`
}

export default function AnalyticsPage() {
  const [d, setD] = useState<Data | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  function load() {
    setBusy(true)
    fetchJson('/api/rafiixr/analytics')
      .then(r => {
        if (!r.ok) { setErr(String(r.data.error || 'Could not load')); return }
        setErr('')
        setD(r.data as unknown as Data)
      })
      .finally(() => setBusy(false))
  }
  useEffect(() => { load() }, [])

  if (err) return <p className="text-sm text-red-600">{err}</p>
  if (!d) return <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />

  const max = Math.max(1, ...d.series.map(s => s.views))
  const totalDevices = d.devices.mobile + d.devices.desktop || 1

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-1">
        <h1 className="font-display text-2xl font-semibold">Analytics</h1>
        <button onClick={load} disabled={busy} className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink-primary disabled:opacity-50">
          <RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>
      <p className="text-sm text-ink-secondary mb-5">Page views on the platform and every store. No cookies and no outside company.</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Views today" value={d.totals.today} />
        <Stat label="Views last 7 days" value={d.totals.week} hint={change(d.totals.week, d.totals.prevWeek)} />
        <Stat label="Views last 30 days" value={d.totals.month} />
        <Stat label="Platform pages" value={d.platformViews} hint="landing and signup, last 7 days" />
      </div>

      <div className="bg-surface-0 rounded-2xl shadow-card p-4 mb-6">
        <p className="font-semibold text-sm flex items-center gap-2 mb-3"><BarChart3 size={15} /> Last 30 days</p>
        <div className="flex items-end gap-[3px] h-32">
          {d.series.map(s => (
            <div key={s.day} className="flex-1 group relative">
              <div
                className="w-full rounded-t bg-brand-500/80 group-hover:bg-brand-600"
                style={{ height: `${Math.max(2, Math.round((s.views / max) * 120))}px` }}
                title={`${s.day}: ${s.views} views`}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-[10px] text-ink-muted mt-1">
          <span>{d.series[0]?.day ?? ''}</span>
          <span>highest day: {max} views</span>
          <span>{d.series[d.series.length - 1]?.day ?? ''}</span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <h2 className="font-semibold mb-2">Busiest stores (7 days)</h2>
          {d.topStores.length === 0 ? (
            <p className="text-sm text-ink-secondary">No store views yet.</p>
          ) : (
            <div className="bg-surface-0 rounded-2xl shadow-card divide-y divide-surface-200 overflow-hidden">
              {d.topStores.map(s => (
                <div key={s.id} className="p-3 flex items-center justify-between gap-3 text-sm">
                  <Link href="/rafiixr/stores" className="truncate font-medium hover:underline">{s.name}</Link>
                  <span className="text-xs text-ink-secondary shrink-0">{s.views} views</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="font-semibold mb-2">Busiest pages (7 days)</h2>
          {d.topPages.length === 0 ? (
            <p className="text-sm text-ink-secondary">No views yet.</p>
          ) : (
            <div className="bg-surface-0 rounded-2xl shadow-card divide-y divide-surface-200 overflow-hidden">
              {d.topPages.map(p => (
                <div key={p.path} className="p-3 flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-mono text-xs">{p.path}</span>
                  <span className="text-xs text-ink-secondary shrink-0">{p.views}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 bg-surface-0 rounded-2xl shadow-card p-4">
        <p className="font-semibold text-sm mb-2">Phone or computer (7 days)</p>
        <div className="flex h-3 rounded-full overflow-hidden bg-surface-200">
          <div className="bg-brand-600" style={{ width: `${(d.devices.mobile / totalDevices) * 100}%` }} />
          <div className="bg-brand-300" style={{ width: `${(d.devices.desktop / totalDevices) * 100}%` }} />
        </div>
        <p className="text-xs text-ink-secondary mt-2">{d.devices.mobile} phone · {d.devices.desktop} computer</p>
      </div>

      <p className="text-[11px] text-ink-muted mt-4">
        Each view is one page load. The table keeps no cookie and no visitor id, so one person who opens 4 pages counts 4 times.
        Views stop if you do not run supabase-migration-monitoring.sql.
      </p>
    </div>
  )
}
