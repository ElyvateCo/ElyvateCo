import { ROOT_DOMAIN } from '@/lib/rootDomain'
import { NextRequest, NextResponse } from 'next/server'
import { supabaseMiddleware } from '@/lib/supabase-server'
import { isThemeKey } from '@/lib/themes/registry'

// The bare platform address (root domain, localhost, Vercel preview URLs)
// shows the Elyvate landing page. Store subdomains and custom domains
// (myshop.elyvate.com, myshop.localhost, shop.theirdomain.com) show stores.
function isPlatformHost(req: NextRequest): boolean {
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(':')[0].toLowerCase()
  const root = ROOT_DOMAIN
  return (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.vercel.app') ||
    (root !== '' && (host === root || host === `www.${root}`))
  )
}

function getMiddlewareIP(req: NextRequest): string {
  const vercelHeader = req.headers.get('x-vercel-forwarded-for')
  const forwarded = req.headers.get('x-forwarded-for')
  const raw = vercelHeader || forwarded
  const ip = raw ? raw.split(',')[0].trim() : 'unknown'
  return ip
}

export async function middleware(req: NextRequest) {
  // ── Automatic IP block check (shared store) ─────────────────────────────
  // Blocked IPs get a 403 on every request. Fail open if Supabase is down.
  const ip = getMiddlewareIP(req)
  const allowlist = (process.env.IP_ALLOWLIST || '').split(',').map(s => s.trim()).filter(Boolean)
  const isLocal = ip === '127.0.0.1' || ip === '::1'
  if (ip && ip !== 'unknown' && !isLocal && !allowlist.includes(ip)) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (url && key) {
      try {
        const r = await fetch(
          `${url}/rest/v1/ip_blocks?ip=eq.${encodeURIComponent(ip)}&blocked_until=gt.${new Date().toISOString()}&select=ip`,
          { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' },
        )
        if (r.ok) {
          const rows = await r.json()
          if (Array.isArray(rows) && rows.length > 0) {
            return new NextResponse('Blocked', { status: 403 })
          }
        }
      } catch { /* fail open */ }
    }
  }

  // Block state-changing API calls that come from another website (CSRF).
  // Browsers always send an Origin header on cross-site POSTs.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.nextUrl.pathname.startsWith('/api/')) {
    const origin = req.headers.get('origin')
    if (origin) {
      let originHost = ''
      try { originHost = new URL(origin).host } catch { /* invalid origin */ }
      const hosts = [req.headers.get('host'), req.headers.get('x-forwarded-host')].filter(Boolean)
      if (!hosts.includes(originHost)) {
        return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 })
      }
    }
  }


  // ── FIX: CVE-2025-29927 ─────────────────────────────────────────────────
  // Attackers can bypass all middleware auth by adding this header to any
  // request, tricking Next.js into thinking middleware already ran.
  // We hard-block any request that contains this header from external sources.
  if (req.headers.get('x-middleware-subrequest')) {
    return new NextResponse('Forbidden', { status: 403 })
  }

  const { pathname, searchParams } = req.nextUrl

  // TEMPORARY preview helper: until a real domain is connected, Vercel's
  // shared *.vercel.app address can't do real subdomains at all — DNS for
  // "ely.yoursite.vercel.app" simply doesn't exist. Visiting
  // "yoursite.vercel.app/?store=ely" previews that store's public pages
  // instead. Only honored on the shared/platform host — a merchant's own
  // connected domain always shows their real store, ignoring this.
  //
  // The ?store= value is remembered in a cookie, so clicking around inside
  // the previewed store (/products, /cart, /checkout...) keeps showing that
  // store instead of dropping back to the default one. Use ?store=off to
  // clear it and see the platform landing page again.
  const PREVIEW_COOKIE = 'elyvate_preview_store'
  const onPlatformHost = isPlatformHost(req)
  const rawParam = (searchParams.get('store') || '').trim().toLowerCase()
  const clearPreview = onPlatformHost && rawParam === 'off'
  const paramStore = onPlatformHost && /^[a-z0-9-]{1,30}$/.test(rawParam) && rawParam !== 'off' ? rawParam : null
  const cookieStore = onPlatformHost && !clearPreview ? (req.cookies.get(PREVIEW_COOKIE)?.value || '') : ''
  const previewStore = paramStore || (/^[a-z0-9-]{1,30}$/.test(cookieStore) ? cookieStore : null)
  const requestHeaders = new Headers(req.headers)
  // Never trust this header from the outside: only the middleware may set it.
  // (Otherwise anyone could send it and make a store's own address act as a different store.)
  requestHeaders.delete('x-preview-store')
  if (previewStore) requestHeaders.set('x-preview-store', previewStore)

  // ── Theme preview (Admin → Themes → Preview) ────────────────────────────
  // The admin shows the live storefront in an <iframe> on the SAME address,
  // with ?__theme=<key>. It is honoured ONLY for a document loaded inside an
  // iframe of our own origin — browsers set Sec-Fetch-Dest/Site themselves and
  // pages can't forge them — so a normal visitor can never be shown (or linked
  // to) a half-saved theme. A short cookie keeps the preview alive while the
  // merchant clicks around inside the frame.
  const THEME_PREVIEW_COOKIE = 'elyvate_theme_preview'
  requestHeaders.delete('x-theme-preview')
  requestHeaders.delete('x-theme-accent')
  const inOwnFrame =
    req.headers.get('sec-fetch-dest') === 'iframe' && req.headers.get('sec-fetch-site') === 'same-origin'
  let themePreview: { key: string; accent: 'theme' | 'keep' } | null = null
  let themeParam: string | null = null
  if (inOwnFrame) {
    const q = (searchParams.get('__theme') || '').trim().toLowerCase()
    if (isThemeKey(q)) {
      themePreview = { key: q, accent: searchParams.get('__accent') === 'keep' ? 'keep' : 'theme' }
      themeParam = `${themePreview.key}.${themePreview.accent}`
    } else {
      const [k, a] = (req.cookies.get(THEME_PREVIEW_COOKIE)?.value || '').split('.')
      if (isThemeKey(k)) themePreview = { key: k, accent: a === 'keep' ? 'keep' : 'theme' }
    }
  }
  if (themePreview) {
    requestHeaders.set('x-theme-preview', themePreview.key)
    requestHeaders.set('x-theme-accent', themePreview.accent)
  }

  let res = NextResponse.next({ request: { headers: requestHeaders } })

  // Home page of the platform itself → landing page (URL stays "/")
  // — unless a preview store was requested, then let it show that store.
  if (pathname === '/' && isPlatformHost(req) && !previewStore) {
    const url = req.nextUrl.clone()
    url.pathname = '/welcome'
    res = NextResponse.rewrite(url, { request: { headers: requestHeaders } })
  }

  if (themeParam) {
    res.cookies.set(THEME_PREVIEW_COOKIE, themeParam, { path: '/', sameSite: 'lax', maxAge: 60 * 10 })
  }

  if (paramStore) {
    res.cookies.set(PREVIEW_COOKIE, paramStore, { path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 })
  } else if (clearPreview) {
    res.cookies.set(PREVIEW_COOKIE, '', { path: '/', maxAge: 0 })
  }

  // ── Login session ───────────────────────────────────────────────────────
  // The admin panel's address is chosen by each merchant, so access control
  // for admin pages lives in the admin layout (it 404s anyone who isn't the
  // store's owner). The middleware's job here:
  //  1. /onboarding needs a logged-in merchant
  //  2. keep a merchant's login session fresh (refreshes expiring tokens
  //     into cookies — server components can't write cookies themselves)
  const hasMerchantSession = req.cookies.getAll().some(c => c.name.startsWith('sb-') && c.name.includes('auth-token'))
  if (pathname === '/onboarding' || (hasMerchantSession && !pathname.startsWith('/api/'))) {
    const sb = supabaseMiddleware(req, res)
    const { data: { user } } = await sb.auth.getUser()
    if (!user && pathname === '/onboarding') {
      const loginUrl = new URL('/login', req.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  // ── Security Headers ────────────────────────────────────────────────────
  // These headers protect against a wide range of common web attacks.

  // Prevent clickjacking — nobody can embed your site in an iframe.
  // The one exception: our OWN pages framing our own pages (same origin), which
  // is what the admin's theme preview needs. A foreign site is still refused.
  res.headers.set('X-Frame-Options', inOwnFrame ? 'SAMEORIGIN' : 'DENY')

  // Force HTTPS — browsers must only connect over HTTPS after first visit
  res.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')

  // Prevent MIME type sniffing — browser must respect Content-Type
  res.headers.set('X-Content-Type-Options', 'nosniff')

  // Stop browsers sending Referer header to external sites
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')

  // Disable dangerous browser features
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')

  // Content Security Policy — controls where resources can load from
  // Protects against XSS, data injection, and malicious script injection
  res.headers.set('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    // Merchants paste font links from any host, so https: is allowed
    "font-src 'self' data: https:",
    // Merchants paste photo links from any host (imgbb, Imgur, Cloudinary...)
    "img-src 'self' data: blob: https:",
    // Hero/product videos can be any admin-pasted HTTPS URL (a CDN, etc.),
    // so media-src must allow https: broadly rather than just Supabase —
    // otherwise pasted video links get silently blocked by the browser.
    "media-src 'self' blob: https:",
    "connect-src 'self' https://*.supabase.co https://*.supabase.in wss://*.supabase.co wss://*.supabase.in https://api.resend.com",
    inOwnFrame ? "frame-ancestors 'self'" : "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '))

  return res
}

export const config = {
  matcher: [
    // Apply to all routes except static files and Next.js internals
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
