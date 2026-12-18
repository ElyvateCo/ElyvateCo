'use client'
import { useEffect, useState } from 'react'
import { ShieldOff, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { fetchJson } from '@/lib/fetchJson'

type Blocked = { ip: string; reason: string; blocked_at: string; blocked_until: string; hits: number }

export default function BlockedIPs() {
  const [list, setList] = useState<Blocked[]>([])
  const [busy, setBusy] = useState(false)
  const [manualIp, setManualIp] = useState('')

  function load() {
    setBusy(true)
    fetchJson('/api/rafiixr/blocked-ips').then(r => {
      if (r.ok) setList((r.data.blocked as Blocked[]) ?? [])
      else toast.error(String(r.data.error || 'Could not load'))
    }).finally(() => setBusy(false))
  }
  useEffect(load, [])

  async function unblock(ip: string) {
    const r = await fetchJson(`/api/rafiixr/blocked-ips?ip=${encodeURIComponent(ip)}`, { method: 'DELETE' })
    if (!r.ok) { toast.error(String(r.data.error || 'Could not unblock')); return }
    toast.success(`Unblocked ${ip}`)
    load()
  }

  async function blockManual() {
    if (!manualIp.trim()) return
    const r = await fetchJson('/api/rafiixr/blocked-ips', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ip: manualIp.trim(), reason: 'manual block', minutes: 60 }) })
    if (!r.ok) { toast.error(String(r.data.error || 'Could not block')); return }
    toast.success(`Blocked ${manualIp.trim()}`)
    setManualIp('')
    load()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h1 className="font-display text-2xl font-semibold">Blocked IPs</h1>
        <button onClick={load} disabled={busy} className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink-primary disabled:opacity-50">
          <RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <div className="bg-surface-0 rounded-2xl shadow-card p-4 mb-4">
        <p className="text-sm text-ink-secondary mb-3">
          IPs blocked automatically for abuse (failed logins, floods, probing). Every block expires on its own. Unblock an honest user below.
        </p>
        <div className="flex gap-2">
          <input className="input" placeholder="IP to block manually" value={manualIp} onChange={e => setManualIp(e.target.value)} />
          <button onClick={blockManual} className="btn-primary !px-4 !py-2.5">Block</button>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-ink-muted bg-surface-0 rounded-2xl shadow-card p-4">No IPs are blocked right now.</p>
      ) : (
        <div className="space-y-2">
          {list.map(b => (
            <div key={b.ip} className="bg-surface-0 rounded-2xl shadow-card p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-sm font-medium">{b.ip}</p>
                <p className="text-xs text-ink-muted">{b.reason} · {b.hits} hits · until {new Date(b.blocked_until).toLocaleString()}</p>
              </div>
              <button onClick={() => unblock(b.ip)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100">
                <ShieldOff size={14} /> Unblock
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
