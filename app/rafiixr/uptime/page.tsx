'use client'
import { useEffect, useState } from 'react'
import { Activity, RefreshCw, BellRing, CheckCircle2, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { fetchJson } from '@/lib/fetchJson'

type Target = {
  target: string; label: string; url: string; up: boolean
  status: number | null; ms: number | null; error: string | null
  checkedAt: string; uptime24h: number | null
}
type Failure = { target: string; label: string; url: string; status: number | null; error: string | null; checkedAt: string }
type Data = {
  telegram: boolean; healthKey: boolean; lastRun: string | null
  targets: Target[]; failures: Failure[]; error?: string
}

function ago(iso?: string | null): string {
  if (!iso) return 'never'
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.round(hours / 24)} d ago`
}

export default function UptimePage() {
  const [d, setD] = useState<Data | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  function load() {
    fetchJson('/api/rafiixr/uptime').then(r => {
      if (!r.ok) { setErr(String(r.data.error || 'Could not load')); return }
      setErr('')
      setD(r.data as unknown as Data)
    })
  }
  useEffect(() => { load() }, [])

  async function checkNow() {
    setBusy(true)
    const r = await fetchJson('/api/rafiixr/uptime', { method: 'POST' }, 60000)
    setBusy(false)
    if (!r.ok) { toast.error(String(r.data.error || 'Check failed')); return }
    const results = (r.data.results as unknown as { ok: boolean }[]) ?? []
    const down = results.filter(x => !x.ok).length
    toast.success(down === 0 ? 'All addresses answer' : `${down} address${down === 1 ? '' : 'es'} do not answer`)
    load()
  }

  if (err) return <p className="text-sm text-red-600">{err}</p>
  if (!d) return <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-1">
        <h1 className="font-display text-2xl font-semibold">Uptime</h1>
        <button onClick={checkNow} disabled={busy} className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink-primary disabled:opacity-50">
          <RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> {busy ? 'Checking…' : 'Check now'}
        </button>
      </div>
      <p className="text-sm text-ink-secondary mb-5">The platform, the health check and your newest store addresses. Last run {ago(d.lastRun)}.</p>

      <div className={`rounded-2xl p-4 mb-5 border ${d.telegram ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
        <p className="font-semibold text-sm flex items-center gap-2"><BellRing size={16} /> Phone alerts are {d.telegram ? 'on' : 'off'}</p>
        <p className="text-xs mt-1 text-ink-secondary">
          {d.telegram
            ? 'When an address goes down or comes back, a Telegram message goes to your phone. It is sent once per change, not on every run.'
            : 'Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in Vercel, then redeploy, to get a message on your phone when a site goes down.'}
        </p>
      </div>

      {d.targets.length === 0 ? (
        <div className="bg-surface-0 rounded-2xl shadow-card p-4">
          <p className="text-sm text-ink-secondary">No check has run yet. Press “Check now” to run the first one.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {d.targets.map(t => (
            <div key={t.target} className="bg-surface-0 rounded-2xl shadow-card p-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-sm flex items-center gap-1.5">
                  {t.up ? <CheckCircle2 size={15} className="text-green-600 shrink-0" /> : <XCircle size={15} className="text-red-600 shrink-0" />}
                  <span className="truncate">{t.label}</span>
                </p>
                <p className="text-[11px] text-ink-muted truncate">{t.url}</p>
                <p className="text-[11px] text-ink-muted mt-1">
                  {t.up ? 'Up' : 'Down'} · {t.status ?? 'no reply'} · {t.ms ?? 0} ms · checked {ago(t.checkedAt)}
                  {t.error ? ` · ${t.error}` : ''}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className={`text-lg font-semibold ${t.up ? 'text-green-700' : 'text-red-600'}`}>{t.uptime24h === null ? '—' : `${t.uptime24h}%`}</p>
                <p className="text-[11px] text-ink-muted">last 24 h</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="font-semibold mt-7 mb-3 flex items-center gap-2"><Activity size={16} /> Recent problems</h2>
      {d.failures.length === 0 ? (
        <p className="text-sm text-ink-secondary">No failed check stored. Good.</p>
      ) : (
        <div className="bg-surface-0 rounded-2xl shadow-card divide-y divide-surface-200 overflow-hidden">
          {d.failures.map((f, i) => (
            <div key={`${f.target}-${i}`} className="p-3.5 text-sm">
              <p className="font-medium">{f.label} <span className="text-ink-muted font-normal">· {f.status ?? 'no reply'}</span></p>
              <p className="text-[11px] text-ink-muted truncate">{f.error ?? '—'} · {new Date(f.checkedAt).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 rounded-2xl bg-surface-100 p-4">
        <p className="font-semibold text-sm mb-1">How often it runs</p>
        <p className="text-xs text-ink-secondary">
          The Vercel cron job runs it once a day (the Hobby plan allows only that). For a check every 5 minutes, sign up to a free
          scheduler such as cron-job.org and point it at <span className="font-mono break-all">{'/api/cron/uptime?key=<HEALTH_KEY>'}</span>.
          {d.healthKey ? '' : ' Add HEALTH_KEY in Vercel first — that key is the password for this address.'}
        </p>
      </div>
    </div>
  )
}
