'use client'
import { fetchJson } from '@/lib/fetchJson'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react'
import toast from 'react-hot-toast'
import AuthShell from '@/components/auth/AuthShell'
import { AUTH_BUTTON, AUTH_BUTTON_STYLE, AUTH_ERROR, AUTH_FIELD } from '@/components/auth/authStyles'

export const dynamic = 'force-dynamic'

function ForgotForm() {
  const params = useSearchParams()
  const linkExpired = params.get('error') === 'expired'
  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent]       = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [wait, setWait]       = useState(0)   // seconds before "send again" unlocks

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(w => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  async function send() {
    const clean = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setErrorMsg('Enter a valid email address.')
      return
    }
    setLoading(true)
    setErrorMsg('')
    const res = await fetchJson('/api/auth/forgot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: clean }),
    })
    setLoading(false)
    if (!res.ok) {
      const message = String(res.data.error || 'Could not send the email')
      setErrorMsg(message)
      toast.error(message)
      return
    }
    setSent(true)
    setWait(60)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    send()
  }

  return (
    <AuthShell variant="recovery">
      <div className="mb-8">
        <h1 className="text-[38px] font-black leading-[1.05] tracking-[-0.035em] text-ink-primary sm:text-[42px]">
          Forgot password?
        </h1>
        <p className="mt-2.5 text-[15px] text-ink-secondary">
          Enter your account email and we&apos;ll send you a link to choose a new password.
        </p>
      </div>

      {linkExpired && !sent && (
        <p className={`mb-5 flex items-start gap-2.5 ${AUTH_ERROR}`}>
          <span className="mt-0.5 shrink-0"><Mail size={16} /></span>
          <span>That reset link is invalid or has expired. Request a new one below.</span>
        </p>
      )}

      {sent ? (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="text-sm leading-relaxed text-emerald-800 dark:text-emerald-300">
              <p className="font-bold">Check your inbox</p>
              <p className="mt-0.5">
                If an account exists for <span className="font-semibold break-all">{email.trim()}</span>, a reset link is on its way. Check spam too.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={send}
            disabled={loading || wait > 0}
            className="flex w-full items-center justify-center gap-2 rounded-[14px] border-2 border-surface-300 bg-surface-0 px-6 py-3.5 text-[15px] font-bold text-ink-primary transition hover:bg-surface-50 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 size={17} className="animate-spin" />}
            {wait > 0 ? `Send again in ${wait}s` : 'Send again'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label className="mb-2 block text-[13.5px] font-bold text-ink-primary" htmlFor="forgot-email">
              Email
            </label>
            <input
              id="forgot-email"
              required
              type="email"
              autoComplete="email"
              className={AUTH_FIELD}
              placeholder="you@email.com"
              value={email}
              onChange={e => { setEmail(e.target.value); if (errorMsg) setErrorMsg('') }}
              autoFocus
            />
          </div>

          {errorMsg && <p className={AUTH_ERROR}>{errorMsg}</p>}

          <button type="submit" disabled={loading} className={AUTH_BUTTON} style={AUTH_BUTTON_STYLE}>
            {loading && <Loader2 size={17} className="animate-spin" />}
            {loading ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}

      <Link href="/login" className="mt-7 flex items-center justify-center gap-1.5 text-[13.5px] font-bold text-ink-secondary transition-colors hover:text-[#5B33F5]">
        <ArrowLeft size={15} /> Back to log in
      </Link>
    </AuthShell>
  )
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[100svh] items-center justify-center bg-surface-0">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#5B33F5] border-t-transparent" />
      </div>
    }>
      <ForgotForm />
    </Suspense>
  )
}
