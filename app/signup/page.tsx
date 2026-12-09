'use client'
import { fetchJson, withTimeout } from '@/lib/fetchJson'
import { ROOT_DOMAIN as REAL_ROOT_DOMAIN } from '@/lib/rootDomain'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mail, Lock, Store, Loader2, Eye, EyeOff, ArrowRight, Check, Globe, Sparkles } from 'lucide-react'
import { supabaseMerchantBrowser } from '@/lib/supabase-merchant'
import toast from 'react-hot-toast'
import AuthShell from '@/components/auth/AuthShell'

const ROOT_DOMAIN = REAL_ROOT_DOMAIN || 'elyvateco.com'

const slugify = (v: string) =>
  v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30)

function passwordScore(pw: string): number {
  let score = 0
  if (pw.length >= 8) score++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  return score
}
const STRENGTH = [
  { label: 'Too short', bar: 'bg-surface-300', text: 'text-ink-muted' },
  { label: 'Weak',      bar: 'bg-red-400',     text: 'text-red-600' },
  { label: 'Fair',      bar: 'bg-amber-400',   text: 'text-amber-600' },
  { label: 'Good',      bar: 'bg-brand-400',   text: 'text-brand-600' },
  { label: 'Strong',    bar: 'bg-emerald-500', text: 'text-emerald-600' },
]

export default function MerchantSignupPage() {
  const [storeName, setStoreName] = useState('')
  const [subdomain, setSubdomain] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [show, setShow]           = useState(false)
  const [loading, setLoading]     = useState(false)
  // Set when Supabase requires the email to be confirmed before logging in
  const [awaitingEmail, setAwaitingEmail] = useState(false)
  // Stays on screen (a toast disappears in seconds) so the exact problem can be read or screenshotted
  const [errorMsg, setErrorMsg] = useState('')
  // A live step-by-step log, so if anything ever hangs you can SEE which step it is stuck on
  const [progress, setProgress] = useState<string[]>([])
  const [resendWait, setResendWait] = useState(0)
  // Required by the form — the server records that the merchant accepted them.
  const [agreed, setAgreed] = useState(false)
  const router = useRouter()

  // Coming from the landing page ("Type your shop name") — pre-fill the form
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('store')?.trim().slice(0, 40)
    if (!q) return
    setStoreName(q)
    setSubdomain(slugify(q))
  }, [])

  useEffect(() => {
    if (resendWait <= 0) return
    const t = setTimeout(() => setResendWait(w => w - 1), 1000)
    return () => clearTimeout(t)
  }, [resendWait])

  // The email link comes back through /auth/callback, which signs them in
  // and drops them in the onboarding wizard (it finishes creating the store).
  function confirmRedirect() {
    return `${window.location.origin}/auth/callback?next=/onboarding`
  }

  function friendlyAuthError(message: string): string {
    if (/rate limit/i.test(message)) return 'Too many emails were sent. Please wait a few minutes and try again.'
    if (/sending .*email|not authorized|smtp/i.test(message)) {
      return `We couldn't send the verification email right now. (${message})`
    }
    if (/already registered|already been registered/i.test(message)) return 'An account with this email already exists. Please log in instead.'
    return message
  }

  async function resendEmail() {
    const sb = supabaseMerchantBrowser()
    const { error } = await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: confirmRedirect() } })
    if (error) { toast.error(friendlyAuthError(error.message)); return }
    toast.success('Email sent again')
    setResendWait(60)
  }

  function fail(step: string, message: string) {
    toast.error(message)
    setErrorMsg(`${step}: ${message}`)
    setLoading(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    setProgress([])
    const t0 = Date.now()
    const note = (msg: string) => setProgress(p => [...p, `${((Date.now() - t0) / 1000).toFixed(1)}s  ${msg}`])
    try {
      // Step 1 — is the store address free?
      note('1/4 checking the store address…')
      const checkRes = await fetchJson(`/api/store/check-subdomain?subdomain=${encodeURIComponent(subdomain.trim())}`, {}, 15000)
      const check = checkRes.data as { available?: boolean; error?: string; subdomain?: string }
      // (If the check itself fails, carry on — the server checks again when the store is created)
      if (checkRes.ok && check.available === false) {
        return fail('Step 1 (store address)', String(check.error || 'That store address is not available'))
      }

      note(checkRes.ok ? 'address is free ✓' : 'address check skipped')

      // Step 2 — create the account. The server makes it already-confirmed
      // (no email needed) unless REQUIRE_EMAIL_CONFIRMATION=true is set in
      // Vercel — then we use the normal Supabase sign-up that emails a link.
      note('2/4 creating your account…')
      const signupRes = await fetchJson('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, storeName: storeName.trim(), subdomain: subdomain.trim(), termsAccepted: true }),
      })
      const pre = signupRes.data as { mode?: string; error?: string }

      if (!signupRes.ok) return fail('Step 2 (create account)', String(pre.error || 'Could not create the account'))

      note('account created ✓')
      if (pre.mode === 'created') {
        // Log in on the server (cookie session) — no browser auth call involved
        note('3/4 logging you in…')
        const loginRes = await fetchJson('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        })
        if (!loginRes.ok) {
          setLoading(false)
          toast.error('Your account was created. Please log in to continue.')
          router.push('/login')
          return
        }
        note('logged in ✓')
      } else {
        const sb = supabaseMerchantBrowser()
        const { data, error } = await withTimeout(sb.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: confirmRedirect(),
            data: {
              store_name: storeName.trim(),
              subdomain: check.subdomain ?? subdomain.trim().toLowerCase(),
              terms_accepted_at: new Date().toISOString(),
              terms_version: '2026-12-08',
            },
          },
        }), 20000, 'The sign-up service did not answer. Please try again.')
        if (error || !data.user) return fail('Step 2 (create account)', friendlyAuthError(error?.message || 'Could not create account'))
        // Supabase hides "this email already exists" by returning a user with no identities
        if (data.user.identities && data.user.identities.length === 0) {
          return fail('Step 2 (create account)', 'An account with this email already exists. Please log in instead.')
        }
        // Email confirmation is required: no session yet. The store is created in
        // onboarding right after they click the link in the email.
        if (!data.session) {
          setAwaitingEmail(true)
          setResendWait(60)
          setLoading(false)
          return
        }
      }

      // Step 3 — create the store for the logged-in account
      note('4/4 creating your store…')
      const created = await fetchJson('/api/store/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeName, subdomain }),
      })
      if (!created.ok) return fail(`Step 3 (create store, HTTP ${created.status})`, String(created.data.error || 'Could not create your store'))

      note('store created ✓ — opening setup')
      setLoading(false)
      toast.success('Store created!')
      router.push('/onboarding')
      router.refresh()
    } catch (err) {
      fail('Unexpected error', err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    }
  }

  // Wired up now — starts working the moment Google is enabled in
  // Supabase → Authentication → Providers (currently left off)
  async function handleGoogle() {
    const sb = supabaseMerchantBrowser()
    await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/onboarding` },
    })
  }

  if (awaitingEmail) {
    return (
      <AuthShell>
        <div className="text-center">
          <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <Mail size={28} />
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Check your inbox</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-secondary">
            We sent a confirmation link to{' '}
            <span className="font-medium text-ink-primary">{email}</span>. Open it to finish
            creating <span className="font-medium text-ink-primary">{storeName}</span>.
            Check your spam folder too.
          </p>
          <button onClick={resendEmail} disabled={resendWait > 0} className="btn-secondary mt-7 w-full !py-3.5 disabled:opacity-60">
            {resendWait > 0 ? `Send again in ${resendWait}s` : 'Send the email again'}
          </button>
          <a href="/login" className="mt-5 block text-sm text-ink-muted hover:text-brand-600">
            Already confirmed? Log in
          </a>
        </div>
      </AuthShell>
    )
  }

  const score = password ? passwordScore(password) : -1
  const meter = score >= 0 ? STRENGTH[password.length < 8 ? 0 : score] : null

  return (
    <AuthShell>
      <div className="mb-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">Get started</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Start your store</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          Free to create. Your storefront goes live in minutes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="store-name">Store name</label>
          <div className="relative">
            <Store size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              id="store-name"
              required
              className="input pl-11"
              placeholder="My Shop"
              value={storeName}
              onChange={e => {
                const v = e.target.value
                setStoreName(v)
                if (!slugEdited) setSubdomain(slugify(v))
              }}
              autoComplete="organization"
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="store-slug">Store address</label>
          <div className="flex items-stretch overflow-hidden rounded-2xl border border-surface-300 bg-surface-0 shadow-xs transition focus-within:border-brand-500 focus-within:shadow-[0_0_0_3px_var(--ring)]">
            <span className="grid place-items-center pl-4 pr-1 text-ink-muted"><Globe size={16} /></span>
            <input
              id="store-slug"
              required
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-ink-primary outline-none placeholder:text-ink-muted"
              placeholder="myshop"
              value={subdomain}
              onChange={e => { setSlugEdited(true); setSubdomain(slugify(e.target.value)) }}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            <span className="flex max-w-[48%] items-center border-l border-surface-200 bg-surface-50 px-3 text-xs font-medium text-ink-muted">
              <span className="truncate">.{ROOT_DOMAIN}</span>
            </span>
          </div>
          {subdomain && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-muted">
              <Sparkles size={12} className="text-brand-500" />
              Your store will live at{' '}
              <span className="font-medium text-ink-secondary">{subdomain}.{ROOT_DOMAIN}</span>
            </p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="signup-email">Email</label>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              id="signup-email"
              required
              type="email"
              autoComplete="email"
              className="input pl-11"
              placeholder="you@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="signup-password">Password</label>
          <div className="relative">
            <Lock size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              id="signup-password"
              required
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              className="input pl-11 pr-12"
              placeholder="At least 8 characters"
              minLength={8}
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShow(s => !s)}
              aria-label={show ? 'Hide password' : 'Show password'}
              className="press absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-ink-muted hover:bg-surface-100 hover:text-ink-secondary"
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {meter && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2, 3].map(i => (
                  <span
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                      i < (password.length < 8 ? 0 : score) ? meter.bar : 'bg-surface-200'
                    }`}
                  />
                ))}
              </div>
              <span className={`text-[11px] font-medium ${meter.text}`}>{meter.label}</span>
            </div>
          )}
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-surface-100/60 p-3 text-xs leading-relaxed text-ink-secondary ring-1 ring-surface-200">
          <input
            type="checkbox"
            required
            className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
            checked={agreed}
            onChange={e => setAgreed(e.target.checked)}
          />
          <span>
            I agree to the{' '}
            <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-brand-600">Terms of Service</a>{' '}
            and{' '}
            <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-brand-600">Privacy Policy</a>,
            and I will only sell products allowed by the{' '}
            <a href="/acceptable-use" target="_blank" rel="noreferrer" className="font-medium text-brand-600">Acceptable Use Policy</a>.
          </span>
        </label>

        {progress.length > 0 && (
          <div className="space-y-0.5 rounded-xl bg-surface-100 px-3 py-2 font-mono text-[11px] text-ink-muted">
            {progress.map((line, i) => <p key={i}>{line}</p>)}
          </div>
        )}

        {errorMsg && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 break-words">{errorMsg}</p>
        )}

        <button type="submit" disabled={loading || !agreed} className="btn-primary w-full !py-3.5 disabled:opacity-60">
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          {loading ? 'Creating your store…' : 'Create my store'}
          {!loading && <ArrowRight size={16} />}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-surface-200" />
        <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">or</span>
        <div className="h-px flex-1 bg-surface-200" />
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        className="press flex w-full items-center justify-center gap-2.5 rounded-2xl border border-surface-200 bg-surface-0 py-3 text-sm font-medium shadow-xs transition hover:border-surface-300 hover:bg-surface-50"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Continue with Google
      </button>

      <p className="mt-8 text-center text-sm text-ink-secondary">
        Already have a store?{' '}
        <a href="/login" className="font-medium text-brand-600 hover:text-brand-700">Log in</a>
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-surface-200 pt-5 text-xs text-ink-muted">
        <a href="/terms" className="hover:text-ink-primary">Terms</a>
        <a href="/privacy" className="hover:text-ink-primary">Privacy</a>
        <a href="/refund-policy" className="hover:text-ink-primary">Refunds</a>
        <a href="/acceptable-use" className="hover:text-ink-primary">Acceptable use</a>
      </div>
    </AuthShell>
  )
}
