import type { Metadata } from 'next'
import StoreNotFound from '@/components/StoreNotFound'
import CubesBackdrop from '@/components/ui/cubes-backdrop'
import { getCurrentStore } from '@/lib/currentStore'

export const metadata: Metadata = {
  title: 'Not found — Elyvate',
  robots: { index: false },
}

// Shown for every 404 that isn't inside a store's own pages:
//  - the address points at a store that doesn't exist ("Store not found")
//  - a store exists but the URL isn't a real page ("Page not found")
export default async function NotFound() {
  const store = await getCurrentStore()
  if (!store) return <StoreNotFound />

  if (store.status === 'suspended') {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-[#0B0920] section-pad overflow-hidden">
        <CubesBackdrop />
        <div className="card relative z-10 p-8 w-full max-w-md text-center">
          <h1 className="font-display text-2xl font-semibold mb-2">This store is unavailable</h1>
          <p className="text-sm text-ink-secondary">{store.store_name} is temporarily closed. Please check back later.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#0B0920] section-pad overflow-hidden">
      <CubesBackdrop />
      <div className="card relative z-10 p-8 w-full max-w-md text-center">
        {/* Decorative: the mascot, looking for the missing page. */}
        <img
          src="/mascot/mascot-still.png"
          alt=""
          width={320}
          height={204}
          aria-hidden="true"
          className="w-[140px] h-auto mx-auto mb-4 animate-floaty motion-reduce:animate-none"
        />
        <p className="text-brand-600 text-sm font-medium tracking-widest uppercase mb-2">404</p>
        <h1 className="font-display text-2xl font-semibold mb-2">Page not found</h1>
        <p className="text-sm text-ink-secondary mb-6">This page doesn&apos;t exist.</p>
        <a href="/" className="btn-primary w-full inline-block">Back to {store.store_name}</a>
      </div>
    </div>
  )
}
