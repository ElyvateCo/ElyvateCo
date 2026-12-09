'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

// Sends one anonymous page view to /api/track on each page change.
// No cookie, no visitor id. The server keeps only the path, the site address,
// the referring site and mobile/desktop (see app/api/track/route.ts).
export default function AnalyticsBeacon() {
  const path = usePathname()

  useEffect(() => {
    if (!path || path.startsWith('/rafiixr') || path.startsWith('/api') || path.startsWith('/_next')) return
    if (typeof navigator === 'undefined') return

    let store: string | null = null
    try { store = new URLSearchParams(window.location.search).get('store') } catch { store = null }

    const payload = JSON.stringify({
      path,
      referrer: (typeof document !== 'undefined' && document.referrer) || '',
      store,
    })

    try {
      const blob = new Blob([payload], { type: 'application/json' })
      if (navigator.sendBeacon && navigator.sendBeacon('/api/track', blob)) return
    } catch {
      // fall through to fetch
    }
    fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {})
  }, [path])

  return null
}
