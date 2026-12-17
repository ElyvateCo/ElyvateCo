'use client'
import { ROOT_DOMAIN } from '@/lib/rootDomain'
import { useEffect, useState } from 'react'
import CubesBackdrop from '@/components/ui/cubes-backdrop'

const PREVIEW_COOKIE = 'elyvate_preview_store'

// Works out which store address the visitor was trying to open, so the page
// can say "There is no store called "mahin"". Only ever shown as plain text.
function requestedStoreName(): string | null {
  const valid = (v: string | null) => (v && /^[a-z0-9-]{1,30}$/i.test(v) && v.toLowerCase() !== 'off' ? v.toLowerCase() : null)

  const fromQuery = valid(new URLSearchParams(window.location.search).get('store'))
  if (fromQuery) return fromQuery

  const host = window.location.hostname.toLowerCase()
  if (ROOT_DOMAIN && host.endsWith(`.${ROOT_DOMAIN}`)) return valid(host.slice(0, -(ROOT_DOMAIN.length + 1)))
  if (host.endsWith('.localhost')) return valid(host.slice(0, -'.localhost'.length))

  const cookie = document.cookie.split('; ').find(c => c.startsWith(`${PREVIEW_COOKIE}=`))
  return cookie ? valid(decodeURIComponent(cookie.split('=')[1] ?? '')) : null
}

export default function StoreNotFound() {
  const [name, setName] = useState<string | null>(null)
  const [homeHref, setHomeHref] = useState('/?store=off')

  useEffect(() => {
    setName(requestedStoreName())
    const host = window.location.hostname.toLowerCase()
    // On a real store address go to the main Elyvate site; on the shared
    // Vercel address just clear the ?store= preview.
    if (ROOT_DOMAIN && host !== ROOT_DOMAIN && host !== `www.${ROOT_DOMAIN}` && host.endsWith(`.${ROOT_DOMAIN}`)) {
      setHomeHref(`https://${ROOT_DOMAIN}`)
    }
  }, [])

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#0B0920] section-pad overflow-hidden">
      <CubesBackdrop />
      <div className="card relative z-10 p-8 w-full max-w-md text-center">
        {/* Decorative: the mascot, holding the box for a store that isn't here. */}
        <img
          src="/mascot/mascot-still.png"
          alt=""
          width={320}
          height={204}
          aria-hidden="true"
          className="w-[148px] h-auto mx-auto mb-5 animate-floaty motion-reduce:animate-none"
        />
        <h1 className="font-display text-2xl font-semibold mb-2">Store not found</h1>
        <p className="text-sm text-ink-secondary mb-6">
          {name
            ? <>There is no store called <span className="font-semibold text-ink-primary">&ldquo;{name}&rdquo;</span> on Elyvate.</>
            : <>We couldn&apos;t find a store at this address.</>}
          {' '}Check the spelling, or create a store of your own.
        </p>
        <div className="space-y-2">
          <a href="/signup" className="btn-primary w-full inline-block">Create your store</a>
          <a href={homeHref} className="btn-outline w-full inline-block">Go to Elyvate</a>
        </div>
      </div>
    </div>
  )
}
