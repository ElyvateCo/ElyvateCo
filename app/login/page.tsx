'use client'
import { fetchJson } from '@/lib/fetchJson'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { supabaseMerchantBrowser } from '@/lib/supabase-merchant'
import toast from 'react-hot-toast'
import AuthShell from '@/components/auth/AuthShell'

export const dynamic = 'force-dynamic'

const FIELD =
  'w-full rounded-[14px] border-2 border-surface-300 bg-surface-0 px-4 py-3.5 text-[15px] text-ink-primary placeholder:text-ink-muted outline-none transition focus:border-[#5B33F5] focus:ring-4 focus:ring-[#5B33F5]/15'

function LoginForm() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow]         = useState(false)
  const [loading, setLoading]   = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const params = useSearchParams()

  // An earlier setup scoped login cookies to ".<this-host>" (e.g.
  // ".elyvateco.vercel.app"). Remove those leftovers so they can't shadow
  // the normal cookies and make a correct login look like it failed.
  useEffect(() => {
    const host = window.location.hostname
    if (!host.endsWith('.vercel.app')) return
    document.cookie.split('; ').forEach(c => {
      const name = c.split('=')[0]
      if (name.startsWith('sb-')) document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.${host}`
    })
  }, [])
  const rawRedirect = params.get('redirect') || '/go-admin'
  // Only ever redirect to a path on this site
  const redirect = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/go-admin'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    // Log in on the server — the session lands in the login cookies directly
    const res = await fetchJson('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!res.ok) {
      const message = String(res.data.error || 'Could not log in')
      setLoading(false)
      setErrorMsg(message)
      toast.error(message)
      return
    }
    window.location.assign(redirect)
  }

  // Wired up now — starts working the moment Google is enabled in
  // Supabase → Authentication → Providers (currently left off)
  async function handleGoogle() {
    const sb = supabaseMerchantBrowser()
    await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirect)}` },
    })
  }

  return (
    <AuthShell variant="login">
      <div className="mb-8">
        <h1 className="text-[38px] font-black leading-[1.05] tracking-[-0.035em] text-ink-primary sm:text-[42px]">
          Log in to your store
        </h1>
        <p className="mt-2.5 text-[15px] text-ink-secondary">Enter your details to open your dashboard.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-2 block text-[13.5px] font-bold text-ink-primary" htmlFor="login-email">Email</label>
          <input
            id="login-email"
            required
            type="email"
            autoComplete="email"
            className={FIELD}
            placeholder="you@email.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            autoFocus
          />
        </div>

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label className="text-[13.5px] font-bold text-ink-primary" htmlFor="login-password">Password</label>
            <a href="/forgot-password" className="text-[13px] font-bold text-[#5B33F5] hover:text-[#4A28D8]">
              Forgot password?
            </a>
          </div>
          <div className="relative">
            <input
              id="login-password"
              required
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              className={`${FIELD} pr-16`}
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShow(s => !s)}
              aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-bold text-ink-primary hover:text-[#5B33F5]"
            >
              {show ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 break-words">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-[14px] px-6 py-4 text-[15px] font-bold text-white transition duration-150 active:scale-[0.985] disabled:opacity-60"
          style={{
            background: 'linear-gradient(180deg, #7052F8 0%, #5B33F5 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 8px 20px -8px rgba(91,51,245,0.7)',
          }}
        >
          {loading ? <Loader2 size={17} className="animate-spin" /> : null}
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-surface-200" />
        <span className="text-[12px] text-ink-secondary">or</span>
        <div className="h-px flex-1 bg-surface-200" />
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        className="flex w-full items-center justify-center gap-3 rounded-[14px] border-2 border-surface-300 bg-surface-0 py-3.5 text-[15px] font-bold text-ink-primary transition hover:bg-surface-50 active:scale-[0.985]"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Continue with Google
      </button>
    </AuthShell>
  )
}

export default function MerchantLoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[100svh] items-center justify-center bg-surface-0">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#5B33F5] border-t-transparent" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  )
}
