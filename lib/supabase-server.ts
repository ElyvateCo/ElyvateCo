import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies, headers } from 'next/headers'
import { cookieDomainFor } from './cookieDomain'
import { NextRequest, NextResponse } from 'next/server'

const supabaseUrl     = process.env.NEXT_PUBLIC_SUPABASE_URL     || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key'

// Use inside Server Components, Route Handlers, and Server Actions.
// Reads the merchant's session from cookies (set by supabaseMerchantBrowser
// on the client — see lib/supabase-merchant.ts).
// Login cookies can't be read by JavaScript, so a page bug (XSS) can no longer
// steal a session. (The "code-verifier" cookie stays readable — the browser
// needs it for Google sign-in.)
const IS_PROD = process.env.NODE_ENV === 'production'
function secure(name: string) {
  return name.includes('code-verifier') ? {} : { httpOnly: true, secure: IS_PROD, sameSite: 'lax' as const }
}

export function supabaseServer() {
  const cookieStore = cookies()
  const h = headers()
  const domain = cookieDomainFor(h.get('x-forwarded-host') || h.get('host'))
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get: (name: string) => cookieStore.get(name)?.value,
      set: (name: string, value: string, options: CookieOptions) => {
        try { cookieStore.set({ name, value, ...options, ...secure(name), ...(domain ? { domain } : {}) }) } catch {
          // Called from a Server Component render — cookies can't be set
          // there. Safe to ignore; middleware refreshes the session instead.
        }
      },
      remove: (name: string, options: CookieOptions) => {
        try { cookieStore.set({ name, value: '', ...options, ...secure(name), ...(domain ? { domain } : {}) }) } catch {}
      },
    },
  })
}

// Use inside middleware.ts — reads/refreshes the session on the
// request/response pair middleware works with (no next/headers there).
export function supabaseMiddleware(req: NextRequest, res: NextResponse) {
  const domain = cookieDomainFor(req.headers.get('x-forwarded-host') || req.headers.get('host'))
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get: (name: string) => req.cookies.get(name)?.value,
      set: (name: string, value: string, options: CookieOptions) => {
        res.cookies.set({ name, value, ...options, ...secure(name), ...(domain ? { domain } : {}) })
      },
      remove: (name: string, options: CookieOptions) => {
        res.cookies.set({ name, value: '', ...options, ...secure(name), ...(domain ? { domain } : {}) })
      },
    },
  })
}
