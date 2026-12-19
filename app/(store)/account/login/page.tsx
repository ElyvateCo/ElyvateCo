'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { supabaseBrowser } from '@/lib/supabase'
import { useAuth } from '@/lib/authContext'
import { withTimeout } from '@/lib/fetchJson'
import toast from 'react-hot-toast'
import AuthShell from '@/components/auth/AuthShell'
import { AUTH_BUTTON, AUTH_BUTTON_STYLE, AUTH_ERROR, AUTH_FIELD } from '@/components/auth/authStyles'

type View = 'signin' | 'signup'

export default function LoginPage() {
  const [view, setView]                 = useState<View>('signin')
  const [email, setEmail]               = useState('')
  const [password, setPassword]         = useState('')
  const [name, setName]                 = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading]           = useState(false)
  const [resetting, setResetting]       = useState(false)
  const [errorMsg, setErrorMsg]         = useState('')
  const { user } = useAuth()
  const router    = useRouter()

  useEffect(() => {
    if (user) router.replace('/account')
  }, [user, router])

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg('')
    setLoading(true)
    try {
      const sb = supabaseBrowser()
      const { error } = await withTimeout(
        sb.auth.signInWithPassword({ email: email.trim(), password }),
        20000,
        'Sign in took too long. Please try again.',
      )
      if (error) { setErrorMsg(error.message); setLoading(false); return }
      toast.success('Welcome back!')
      router.push('/account')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg('')
    if (!name.trim()) { setErrorMsg('Please enter your name.'); return }
    if (password.length < 6) { setErrorMsg('Password must be at least 6 characters.'); return }
    setLoading(true)
    try {
      const sb = supabaseBrowser()
      const { error } = await withTimeout(
        sb.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() } },
        }),
        20000,
        'Sign up took too long. Please try again.',
      )
      if (error) { setErrorMsg(error.message); setLoading(false); return }
      toast.success('Account created!')
      router.push('/account')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create the account. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleForgotPassword() {
    setErrorMsg('')
    if (!email.trim()) {
      setErrorMsg('Enter your email above first, then tap Forgot password.')
      return
    }
    setResetting(true)
    try {
      const sb = supabaseBrowser()
      const { error } = await withTimeout(
        sb.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/account/reset-password`,
        }),
        20000,
        'Sending the reset email took too long. Please try again.',
      )
      if (error) { setErrorMsg(error.message); return }
      toast.success('Password reset link sent — check your inbox.')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send the reset email. Please try again.')
    } finally {
      setResetting(false)
    }
  }

  return (
    <AuthShell variant="shopper">
      <div className="mb-8">
        <h1 className="text-[38px] font-black leading-[1.05] tracking-[-0.035em] text-ink-primary sm:text-[42px]">
          {view === 'signin' ? 'Sign in to your account' : 'Create your account'}
        </h1>
        <p className="mt-2.5 text-[15px] text-ink-secondary">
          {view === 'signin' ? 'Track orders and open your saved favorites.' : 'Save favorites and check out faster next time.'}
        </p>
      </div>

      <form onSubmit={view === 'signin' ? handleSignIn : handleSignUp} className="space-y-5">
        {view === 'signup' && (
          <div>
            <label className="mb-2 block text-[13.5px] font-bold text-ink-primary" htmlFor="shopper-name">Full name</label>
            <input
              id="shopper-name"
              required
              autoComplete="name"
              className={AUTH_FIELD}
              placeholder="Your name"
              value={name}
              onChange={e => { setName(e.target.value); if (errorMsg) setErrorMsg('') }}
            />
          </div>
        )}

        <div>
          <label className="mb-2 block text-[13.5px] font-bold text-ink-primary" htmlFor="shopper-email">Email</label>
          <input
            id="shopper-email"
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

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label className="text-[13.5px] font-bold text-ink-primary" htmlFor="shopper-password">Password</label>
            {view === 'signin' && (
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={resetting}
                className="text-[13px] font-bold text-[#5B33F5] transition-colors hover:text-[#4A28D8] disabled:opacity-50"
              >
                {resetting ? 'Sending…' : 'Forgot password?'}
              </button>
            )}
          </div>
          <div className="relative">
            <input
              id="shopper-password"
              required
              type={showPassword ? 'text' : 'password'}
              autoComplete={view === 'signin' ? 'current-password' : 'new-password'}
              className={`${AUTH_FIELD} pr-16`}
              placeholder={view === 'signup' ? 'Min. 6 characters' : '••••••••'}
              minLength={view === 'signup' ? 6 : undefined}
              value={password}
              onChange={e => { setPassword(e.target.value); if (errorMsg) setErrorMsg('') }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(s => !s)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-bold text-ink-primary hover:text-[#5B33F5]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        {errorMsg && <p className={AUTH_ERROR}>{errorMsg}</p>}

        <button type="submit" disabled={loading} className={AUTH_BUTTON} style={AUTH_BUTTON_STYLE}>
          {loading && <Loader2 size={17} className="animate-spin" />}
          {loading ? (view === 'signin' ? 'Signing in…' : 'Creating account…') : (view === 'signin' ? 'Sign in' : 'Create account')}
        </button>
      </form>

      <p className="mt-7 text-center text-[13.5px] text-ink-secondary">
        {view === 'signin' ? (
          <>
            New here?{' '}
            <button
              type="button"
              onClick={() => { setView('signup'); setErrorMsg('') }}
              className="font-bold text-[#5B33F5] hover:text-[#4A28D8]"
            >
              Create an account
            </button>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => { setView('signin'); setErrorMsg('') }}
              className="font-bold text-[#5B33F5] hover:text-[#4A28D8]"
            >
              Sign in
            </button>
          </>
        )}
      </p>
    </AuthShell>
  )
}
