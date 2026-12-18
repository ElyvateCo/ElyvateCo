'use client'
import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'
import { fetchJson } from '@/lib/fetchJson'
import type { LegalDetails } from '@/lib/legalDefaults'
import { missingLegalFields } from '@/lib/legalDefaults'

const PAGES = [
  { href: '/terms', label: 'Terms of Service' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/refund-policy', label: 'Refund Policy' },
  { href: '/acceptable-use', label: 'Acceptable Use' },
]

function Field({ label, hint, value, onChange, max, area, placeholder }: {
  label: string; hint?: string; value: string; onChange: (v: string) => void; max?: number; area?: boolean; placeholder?: string
}) {
  return (
    <div>
      <label className="label">{label}</label>
      {area
        ? <textarea className="input" rows={2} maxLength={max} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
        : <input className="input" maxLength={max} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />}
      {hint && <p className="text-[11px] text-ink-muted mt-1">{hint}</p>}
    </div>
  )
}

function NumberField({ label, hint, value, onChange }: { label: string; hint: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" type="number" min={1} max={365} inputMode="numeric" value={String(value)} onChange={e => onChange(Number(e.target.value))} />
      <p className="text-[11px] text-ink-muted mt-1">{hint}</p>
    </div>
  )
}

export default function LegalEditor() {
  const [d, setD] = useState<LegalDetails | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchJson('/api/rafiixr/legal').then(r => { if (r.ok) setD(r.data.details as unknown as LegalDetails) })
  }, [])

  if (!d) return <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />

  const edit = (patch: Partial<LegalDetails>) => setD(prev => (prev ? { ...prev, ...patch } : prev))

  async function save() {
    setBusy(true)
    const r = await fetchJson('/api/rafiixr/legal', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d),
    })
    setBusy(false)
    if (!r.ok) { toast.error(String(r.data.error || 'Could not save')); return }
    setD(r.data.details as unknown as LegalDetails)
    toast.success('Business details saved — all legal pages are live now')
  }

  async function reset() {
    if (!confirm('Clear the saved business details and go back to the built-in text? The legal pages will show [brackets] again.')) return
    const r = await fetchJson('/api/rafiixr/legal', { method: 'DELETE' })
    if (r.ok && r.data.details) setD(r.data.details as unknown as LegalDetails)
    toast.success('Back to the built-in text')
  }

  const missing = missingLegalFields(d)

  return (
    <div className="pb-24">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Legal pages</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Enter your business details once. They appear on the Terms, Privacy, Refund and Acceptable Use pages as soon as you save.
          </p>
        </div>
        <a href="/terms" target="_blank" rel="noreferrer" className="shrink-0 inline-flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-xl bg-surface-0 shadow-card">
          <ExternalLink size={14} /> Open
        </a>
      </div>

      {missing.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 mb-4">
          Still empty: <strong>{missing.join(', ')}</strong>. The legal pages show <code>[brackets]</code> for these until you fill them.
        </div>
      )}

      <div className="bg-surface-0 rounded-2xl shadow-card p-4 mb-4 space-y-3">
        <h2 className="font-semibold">Business details</h2>
        <Field label="Legal business name" hint="Your registered business or owner name, as it should appear in the agreement." placeholder="e.g. Rafi Enterprise" value={d.legalName} max={120} onChange={v => edit({ legalName: v })} />
        <Field label="Business address" area hint="Full address: shop or office, road, area, city, postcode." placeholder="e.g. House 12, Road 5, Dhanmondi, Dhaka 1205, Bangladesh" value={d.address} max={240} onChange={v => edit({ address: v })} />
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Phone number" hint="A number customers can call during business hours." placeholder="e.g. +880 1XXX-XXXXXX" value={d.phone} max={40} onChange={v => edit({ phone: v })} />
          <Field label="Support email" hint="Shown on every legal page for questions and refund requests." placeholder="support@elyvateco.com" value={d.email} max={120} onChange={v => edit({ email: v })} />
        </div>
      </div>

      <div className="bg-surface-0 rounded-2xl shadow-card p-4 mb-4 space-y-3">
        <h2 className="font-semibold">Policy numbers</h2>
        <p className="text-xs text-ink-muted -mt-1">The numbers written into the Refund Policy.</p>
        <div className="grid sm:grid-cols-3 gap-3">
          <NumberField label="Refund window (days)" hint="Days after a charge when a merchant can ask for a full refund." value={d.refundDays} onChange={v => edit({ refundDays: v })} />
          <NumberField label="Shutdown notice (days)" hint="Days of warning before the platform closes." value={d.noticeDays} onChange={v => edit({ noticeDays: v })} />
          <NumberField label="Reply time (business days)" hint="Days we aim to take to answer a refund request." value={d.replyDays} onChange={v => edit({ replyDays: v })} />
        </div>
      </div>

      <div className="bg-surface-0 rounded-2xl shadow-card p-4 mb-4">
        <h2 className="font-semibold mb-2">See the pages</h2>
        <div className="flex flex-wrap gap-2">
          {PAGES.map(p => (
            <a key={p.href} href={p.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-xl bg-surface-100 hover:bg-surface-200 text-ink-primary">
              {p.label} <ExternalLink size={13} />
            </a>
          ))}
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-surface-0/95 backdrop-blur border-t border-surface-200 p-3">
        <div className="max-w-5xl mx-auto flex gap-2 justify-end">
          <button onClick={reset} className="px-4 py-2.5 rounded-xl text-sm text-red-600 hover:bg-red-50">Reset to original</button>
          <button onClick={save} disabled={busy} className="btn-primary !px-8 !py-2.5 disabled:opacity-60">{busy ? 'Saving…' : 'Save & publish'}</button>
        </div>
      </div>
    </div>
  )
}
