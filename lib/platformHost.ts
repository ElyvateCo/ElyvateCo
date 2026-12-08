import { headers } from 'next/headers'
import { ROOT_DOMAIN } from './rootDomain'

// True when the request is on the platform's own address (the root domain,
// www., localhost or a *.vercel.app preview) rather than on a store's
// subdomain or custom domain. Mirrors middleware.ts / lib/currentStore.ts so
// platform-only pages can tell the two apart.
export function isPlatformHost(): boolean {
  const raw = headers().get('x-forwarded-host') || headers().get('host') || ''
  const host = raw.split(':')[0].toLowerCase()
  return (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.vercel.app') ||
    (ROOT_DOMAIN !== '' && (host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}`))
  )
}

// Absolute platform URL for sitemap/robots/canonical links. NEXT_PUBLIC_APP_URL
// is what the app uses everywhere else, so the two never disagree.
export const PLATFORM_URL = (
  process.env.NEXT_PUBLIC_APP_URL ||
  (ROOT_DOMAIN ? `https://${ROOT_DOMAIN}` : 'https://elyvateco.com')
).replace(/\/$/, '')
