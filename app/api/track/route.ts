import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { ROOT_DOMAIN } from '@/lib/rootDomain'

export const dynamic = 'force-dynamic'

// Records one page view. No cookies, no visitor id, no third party: the row
// holds only the address, the path, the referring site and "mobile/desktop".
// The beacon must never slow a page down or show an error, so it always
// answers 204 and every failure is swallowed.
const BOTS = /bot|crawler|spider|slurp|headless|preview|monitor|uptime/i

function platformHost(host: string): boolean {
  return (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.vercel.app') ||
    (ROOT_DOMAIN !== '' && (host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}`))
  )
}

export async function POST(req: NextRequest) {
  try {
    const ua = req.headers.get('user-agent') || ''
    if (!ua || BOTS.test(ua)) return new NextResponse(null, { status: 204 })

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
    const rawPath = typeof body.path === 'string' ? body.path : '/'
    const path = rawPath.split('?')[0].slice(0, 300) || '/'
    if (path.startsWith('/api') || path.startsWith('/_next') || path.startsWith('/rafiixr')) {
      return new NextResponse(null, { status: 204 })
    }

    const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(':')[0].toLowerCase()
    const referrer = typeof body.referrer === 'string' ? body.referrer.slice(0, 300) : null
    const device = /mobile|android|iphone|ipad/i.test(ua) ? 'mobile' : 'desktop'

    // Which store? A subdomain of the root domain, or the ?store= preview name.
    let subdomain: string | null = null
    if (ROOT_DOMAIN && host.endsWith(`.${ROOT_DOMAIN}`) && !platformHost(host)) {
      subdomain = host.slice(0, -(ROOT_DOMAIN.length + 1))
    } else if (typeof body.store === 'string' && body.store.trim()) {
      subdomain = body.store.trim().toLowerCase().slice(0, 60)
    }

    const db = supabaseAdmin()
    let storeId: string | null = null
    if (subdomain) {
      const { data } = await db.from('stores').select('id').eq('subdomain', subdomain).maybeSingle()
      storeId = (data?.id as string | undefined) ?? null
    }

    await db.from('page_views').insert({
      store_id: storeId,
      host: host || 'unknown',
      path,
      referrer: referrer && !referrer.startsWith('http://localhost') ? referrer : null,
      device,
    })
  } catch (err) {
    console.error('track: could not store view', err)
  }
  return new NextResponse(null, { status: 204 })
}
