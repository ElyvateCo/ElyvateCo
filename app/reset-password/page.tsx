'use client'
import { fetchJson } from '@/lib/fetchJson'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import AuthShell from '@/components/auth/AuthShell'
import { AUTH_BUTTON, AUTH_BUTTON_STYLE, AUTH_ERROR, AUTH_FIELD } from '@/components/auth/authStyles'

export const dynamic = 'force-dynamic'

const MIN_LENGTH = 8
const MAX_LENGTH = 72

function PasswordField({ id, label, value, onChange, show, onToggleShow, autoComplete = 'new-password', autoFocus, placeholder = 'Min. 8 characters' }: {
  id: string; label: string; value: string; onChange: (v: string) => void
  show: boolean; onToggleShow: () => void; autoComplete?: string; autoFocus?: boolean; placeholder?: string
}) {
  return (
    <div>
      <label className="mb-2 block text-[13.5px] font-bold text-ink-primary" htmlFor={id}>{label}</label>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"><Lock size={15} /></span>
        <input
          id={id}
          required
          type={show ? 'text' : 'password'}
          className={`${AUTH_FIELD} pl-11 pr-16`}
          placeholder={placeholder}
          minLength={MIN_LENGTH}
          maxLength={MAX_LENGTH}
          value={value}
          onChange={e => onChange(e.target.value)}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-bold text-ink-primary hover:text-[#5B33F5]"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
    </div>
  )
}

type LinkState = 'checking' | 'valid' | 'invalid' | 'error'

export default function ResetPasswordPage() {
  const [link, setLink]         = useState<LinkState>('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [show, setShow]         = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [done, setDone]         = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  function checkLink() {
    setLink('checking')
    fetchJson('/api/auth/password').then(r => {
      if (r.status === 0) { setLink('error'); return }
      setLink(r.ok && r.data.valid === true ? 'valid' : 'invalid')
    })
  }

  useEffect(() => { checkLink() }, [])

  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => window.location.assign('/go-admin'), 1600)
    return () => clearTimeout(t)
  }, [done])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < MIN_LENGTH) { setErrorMsg(`Password must be at least ${MIN_LENGTH} characters.`); return }
    if (password.length > MAX_LENGTH) { setErrorMsg(`Password must be ${MAX_LENGTH} characters or less.`); return }
    if (password !== confirm) { setErrorMsg('The two passwords do not match.'); return }

    setLoading(true)
    setErrorMsg('')
    const res = await fetchJson('/api/auth/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    setLoading(false)
    if (!res.ok) {
      const message = String(res.data.error || 'Could not save the password')
      setErrorMsg(message)
      if (res.status === 401) setLink('invalid')
      return
    }
    setDone(true)
    toast.success('Password updated!')
  }

  if (done) {
    return (
      <AuthShell variant="recovery">
        <div className="rounded-3xl border border-surface-200 bg-surface-0 p-8 text-center shadow-card">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-500/15">
            <CheckCircle2 size={30} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-[28px] font-black leading-tight tracking-[-0.03em] text-ink-primary">Password updated</h1>
          <p className="mx-auto mt-2.5 max-w-[320px] text-[15px] text-ink-secondary">
            Your new password is saved. Taking you to your dashboard now…
          </p>
          <a href="/go-admin" className={`mt-7 ${AUTH_BUTTON}`} style={AUTH_BUTTON_STYLE}>
            Go to dashboard
          </a>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell variant="recovery">
      <div className="mb-8">
        <h1 className="text-[38px] font-black leading-[1.05] tracking-[-0.035em] text-ink-primary sm:text-[42px]">
          Choose a new password
        </h1>
        <p className="mt-2.5 text-[15px] text-ink-secondary">Use at least {MIN_LENGTH} characters. Then you can log in again.</p>
      </div>

      {link === 'checking' && (
        <div className="flex items-center gap-3 rounded-2xl border border-surface-200 bg-surface-50 px-4 py-5 text-sm text-ink-secondary">
          <Loader2 size={18} className="animate-spin text-[#5B33F5]" />
          Checking your reset link…
        </div>
      )}

      {link === 'error' && (
        <div className="space-y-5">
          <p className={AUTH_ERROR}>We could not check your reset link. Check your connection and try again.</p>
          <button
            type="button"
            onClick={checkLink}
            className={AUTH_BUTTON}
            style={AUTH_BUTTON_STYLE}
          >
            Try again
          </button>
        </div>
      )}

      {link === 'invalid' && (
        <div className="rounded-3xl border border-surface-200 bg-surface-0 p-6 shadow-card">
          <h2 className="text-xl font-bold text-ink-primary">This link is invalid or expired</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            Reset links work only once and for a short time. Request a fresh link and try again.
          </p>
          <Link href="/forgot-password" className={`mt-6 ${AUTH_BUTTON}`} style={AUTH_BUTTON_STYLE}>
            Request a new link
          </Link>
        </div>
      )}

      {link === 'valid' && (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <PasswordField
            id="reset-password"
            label="New password"
            value={password}
            onChange={v => { setPassword(v); if (errorMsg) setErrorMsg('') }}
            show={show}
            onToggleShow={() => setShow(s => !s)}
            autoFocus
          />
          <PasswordField
            id="reset-password-confirm"
            label="Confirm new password"
            value={confirm}
            onChange={v => { setConfirm(v); if (errorMsg) setErrorMsg('') }}
            show={showConfirm}
            onToggleShow={() => setShowConfirm(s => !s)}
            placeholder="Type it again"
          />

          {errorMsg && <p className={AUTH_ERROR}>{errorMsg}</p>}

          <button type="submit" disabled={loading} className={AUTH_BUTTON} style={AUTH_BUTTON_STYLE}>
            {loading && <Loader2 size={17} className="animate-spin" />}
            {loading ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}

      <Link href="/login" className="mt-7 flex items-center justify-center gap-1.5 text-[13.5px] font-bold text-ink-secondary transition-colors hover:text-[#5B33F5]">
        <ArrowLeft size={15} /> Back to log in
      </Link>
    </AuthShell>
  )
}
