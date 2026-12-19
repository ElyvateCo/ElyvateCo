'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'
import { supabaseBrowser } from '@/lib/supabase'
import { withTimeout } from '@/lib/fetchJson'
import toast from 'react-hot-toast'
import AuthShell from '@/components/auth/AuthShell'
import { AUTH_BUTTON, AUTH_BUTTON_STYLE, AUTH_ERROR, AUTH_FIELD } from '@/components/auth/authStyles'

const MIN_LENGTH = 8
const MAX_LENGTH = 72

type Phase = 'checking' | 'ready' | 'expired' | 'done'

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

export default function ResetPasswordPage() {
  const router = useRouter()
  const [phase, setPhase]       = useState<Phase>('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [show, setShow]         = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [email, setEmail]       = useState('')
  const [sending, setSending]   = useState(false)
  const [linkSent, setLinkSent] = useState(false)
  const [resendError, setResendError] = useState('')
  const foundSession = useRef(false)

  // The email link lands here. Supabase puts the recovery session in the URL
  // (a code, or tokens in the hash). The browser client picks it up, but that
  // can fail or take a moment — so watch for it, handle error links, and never
  // leave the page spinning forever.
  useEffect(() => {
    const sb = supabaseBrowser()
    let cancelled = false

    const accept = () => {
      if (cancelled || foundSession.current) return
      foundSession.current = true
      setPhase('ready')
    }

    const url = new URL(window.location.href)
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
    const linkError = url.searchParams.get('error') || url.searchParams.get('error_code') || hash.get('error') || hash.get('error_code')
    if (linkError) {
      setPhase('expired')
      return
    }

    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session) accept()
    })

    const check = async () => {
      try {
        const { data } = await sb.auth.getSession()
        if (data.session) accept()
      } catch { /* keep waiting until the timeout */ }
    }

    void check()
    const poll = setInterval(check, 350)
    const timeout = setTimeout(() => { if (!foundSession.current) setPhase('expired') }, 8000)

    return () => {
      cancelled = true
      clearInterval(poll)
      clearTimeout(timeout)
      sub.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (phase !== 'done') return
    const t = setTimeout(() => router.replace('/account'), 1600)
    return () => clearTimeout(t)
  }, [phase, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < MIN_LENGTH) { setErrorMsg(`Password must be at least ${MIN_LENGTH} characters.`); return }
    if (password.length > MAX_LENGTH) { setErrorMsg(`Password must be ${MAX_LENGTH} characters or less.`); return }
    if (password !== confirm) { setErrorMsg('The two passwords do not match.'); return }

    setLoading(true)
    setErrorMsg('')
    try {
      const sb = supabaseBrowser()
      const { error } = await withTimeout(
        sb.auth.updateUser({ password }),
        20000,
        'Saving took too long. Please try again.',
      )
      if (error) {
        const message = /session|jwt|expired|not logged/i.test(error.message)
          ? 'This reset link has expired. Request a new link below.'
          : error.message
        setErrorMsg(message)
        if (/session|jwt|expired|not logged/i.test(error.message)) setPhase('expired')
        return
      }
      toast.success('Password updated!')
      setPhase('done')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save the password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function sendNewLink(e: React.FormEvent) {
    e.preventDefault()
    const clean = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) { setResendError('Enter a valid email address.'); return }
    setSending(true)
    setResendError('')
    try {
      const sb = supabaseBrowser()
      const { error } = await withTimeout(
        sb.auth.resetPasswordForEmail(clean, {
          redirectTo: `${window.location.origin}/account/reset-password`,
        }),
        20000,
        'Sending the email took too long. Please try again.',
      )
      if (error) { setResendError(error.message); return }
      setLinkSent(true)
    } catch (err) {
      setResendError(err instanceof Error ? err.message : 'Could not send the reset email. Please try again.')
    } finally {
      setSending(false)
    }
  }

  if (phase === 'checking') {
    return (
      <AuthShell variant="shopper">
        <div className="mb-8">
          <h1 className="text-[38px] font-black leading-[1.05] tracking-[-0.035em] text-ink-primary sm:text-[42px]">Reset your password</h1>
          <p className="mt-2.5 text-[15px] text-ink-secondary">Checking your reset link…</p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-surface-200 bg-surface-50 px-4 py-5 text-sm text-ink-secondary">
          <Loader2 size={18} className="animate-spin text-[#5B33F5]" />
          This takes a second.
        </div>
      </AuthShell>
    )
  }

  if (phase === 'expired') {
    return (
      <AuthShell variant="shopper">
        <div className="mb-8">
          <h1 className="text-[38px] font-black leading-[1.05] tracking-[-0.035em] text-ink-primary sm:text-[42px]">Reset link expired</h1>
          <p className="mt-2.5 text-[15px] text-ink-secondary">
            This link is invalid, used, or opened in a different browser. Enter your email and we&apos;ll send a fresh one.
          </p>
        </div>

        {linkSent ? (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <p className="text-sm leading-relaxed text-emerald-800 dark:text-emerald-300">
              A new reset link is on its way to <span className="font-semibold break-all">{email.trim()}</span>. Open it in this browser.
            </p>
          </div>
        ) : (
          <form onSubmit={sendNewLink} className="space-y-5" noValidate>
            <div>
              <label className="mb-2 block text-[13.5px] font-bold text-ink-primary" htmlFor="reset-email">Email</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"><Mail size={15} /></span>
                <input
                  id="reset-email"
                  required
                  type="email"
                  autoComplete="email"
                  className={`${AUTH_FIELD} pl-11`}
                  placeholder="you@email.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); if (resendError) setResendError('') }}
                  autoFocus
                />
              </div>
            </div>
            {resendError && <p className={AUTH_ERROR}>{resendError}</p>}
            <button type="submit" disabled={sending} className={AUTH_BUTTON} style={AUTH_BUTTON_STYLE}>
              {sending && <Loader2 size={17} className="animate-spin" />}
              {sending ? 'Sending…' : 'Send a new link'}
            </button>
          </form>
        )}

        <Link href="/account/login" className="mt-7 flex items-center justify-center gap-1.5 text-[13.5px] font-bold text-ink-secondary transition-colors hover:text-[#5B33F5]">
          <ArrowLeft size={15} /> Back to sign in
        </Link>
      </AuthShell>
    )
  }

  if (phase === 'done') {
    return (
      <AuthShell variant="shopper">
        <div className="rounded-3xl border border-surface-200 bg-surface-0 p-8 text-center shadow-card">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-500/15">
            <CheckCircle2 size={30} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-[28px] font-black leading-tight tracking-[-0.03em] text-ink-primary">Password updated</h1>
          <p className="mx-auto mt-2.5 max-w-[320px] text-[15px] text-ink-secondary">
            Your new password is saved. Taking you to your account now…
          </p>
          <Link href="/account" className={`mt-7 ${AUTH_BUTTON}`} style={AUTH_BUTTON_STYLE}>
            Go to my account
          </Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell variant="shopper">
      <div className="mb-8">
        <h1 className="text-[38px] font-black leading-[1.05] tracking-[-0.035em] text-ink-primary sm:text-[42px]">
          Choose a new password
        </h1>
        <p className="mt-2.5 text-[15px] text-ink-secondary">Use at least {MIN_LENGTH} characters. Then sign in with it next time.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <PasswordField
          id="shopper-new-password"
          label="New password"
          value={password}
          onChange={v => { setPassword(v); if (errorMsg) setErrorMsg('') }}
          show={show}
          onToggleShow={() => setShow(s => !s)}
          autoFocus
        />
        <PasswordField
          id="shopper-confirm-password"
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

      <Link href="/account/login" className="mt-7 flex items-center justify-center gap-1.5 text-[13.5px] font-bold text-ink-secondary transition-colors hover:text-[#5B33F5]">
        <ArrowLeft size={15} /> Back to sign in
      </Link>
    </AuthShell>
  )
}
