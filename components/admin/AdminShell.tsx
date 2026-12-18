'use client'
import { fetchJson } from '@/lib/fetchJson'
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Menu, X, ExternalLink, LogOut } from 'lucide-react'
import AdminSidebar from './AdminSidebar'
import { AdminPathProvider } from './AdminPathContext'
import DarkModeToggle from '@/components/store/DarkModeToggle'

// Same cookie middleware.ts uses for the ?store= preview
const PREVIEW_COOKIE = 'elyvate_preview_store'

type Props = {
  storeName: string
  subdomain: string
  storeUrl: string      // where "View Store" goes
  storeLabel: string    // short address shown under the store name
  adminPath?: string    // this store's admin address (defaults to "admin")
  plan?: 'free' | 'pro' | 'business'
  planExpiresAt?: string | null
  trialEndsAt?: string | null
  trialActive?: boolean
  proLocked?: boolean
  children: React.ReactNode
}

const PLAN_LABEL = { free: 'Free', pro: 'Pro', business: 'Business' } as const

// Shown above the page only when a paid plan is close to its end date (or has
// just ended), so a merchant is never surprised by a feature turning off.
function PlanNotice({ plan, planExpiresAt, adminPath }: { plan: 'free' | 'pro' | 'business'; planExpiresAt: string | null; adminPath: string }) {
  if (!planExpiresAt) return null
  const end = new Date(planExpiresAt).getTime()
  if (Number.isNaN(end)) return null
  const daysLeft = Math.ceil((end - Date.now()) / 86400_000)
  const ended = daysLeft <= 0
  if (!ended && daysLeft > 7) return null

  return (
    <div className={`rounded-2xl border p-3.5 mb-4 flex flex-wrap items-center justify-between gap-2 text-sm ${ended ? 'bg-red-50 border-red-200 text-red-800' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
      <p>
        {ended
          ? `Your ${PLAN_LABEL[plan]} plan ended on ${new Date(planExpiresAt).toLocaleDateString()}. Paid features are off now.`
          : `Your ${PLAN_LABEL[plan]} plan ends in ${daysLeft} day${daysLeft === 1 ? '' : 's'}. Renew to keep your features.`}
      </p>
      <a href={`/${adminPath}/billing`} className="shrink-0 px-3 py-1.5 rounded-xl bg-surface-0 border border-current/20 font-semibold">
        {ended ? 'Choose a plan' : 'Renew'}
      </a>
    </div>
  )
}

// Shown while the store is on a free trial, so the merchant always knows how
// many days of Pro features are left and where to upgrade before it ends.
function TrialNotice({ trialEndsAt, adminPath }: { trialEndsAt: string | null; adminPath: string }) {
  if (!trialEndsAt) return null
  const end = new Date(trialEndsAt).getTime()
  if (Number.isNaN(end)) return null
  const daysLeft = Math.ceil((end - Date.now()) / 86400_000)
  if (daysLeft <= 0) return null
  const urgent = daysLeft <= 7
  const veryUrgent = daysLeft <= 3
  return (
    <div className={`rounded-2xl border p-3.5 mb-4 flex flex-wrap items-center justify-between gap-2 text-sm ${veryUrgent ? 'bg-red-50 border-red-200 text-red-800' : urgent ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-brand-50 border-brand-200 text-brand-900'}`}>
      <p>
        Free trial: <span className="font-semibold">{daysLeft} day{daysLeft === 1 ? '' : 's'} left</span> of Pro features.
        {veryUrgent ? ' Upgrade now to avoid losing features.' : urgent ? ' Upgrade soon to keep your features.' : ' Enjoy all Pro features while it lasts.'}
      </p>
      <a href={`/${adminPath}/billing`} className="shrink-0 px-3 py-1.5 rounded-xl bg-surface-0 border border-current/20 font-semibold">
        Upgrade to Pro
      </a>
    </div>
  )
}

// Shown when this store is on the free version (no paid plan and no active
// trial). The saved design is kept, so paying or a trial turns it back on.
function ProLockedNotice({ adminPath }: { adminPath: string }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 text-amber-900 p-3.5 mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
      <p>
        <span className="font-semibold">This store is on the free version.</span> Premium themes, background video, custom font and online payments are off until the free trial is on or you get a paid plan. Your saved design is kept. Orders and products are not affected.
      </p>
      <a href={`/${adminPath}/billing`} className="shrink-0 px-3 py-1.5 rounded-xl bg-surface-0 border border-current/20 font-semibold">
        See plans
      </a>
    </div>
  )
}

export default function AdminShell({ storeName, subdomain, storeUrl, storeLabel, adminPath = 'admin', plan = 'free', planExpiresAt = null, trialEndsAt = null, trialActive = false, proLocked = false, children }: Props) {
  const router = useRouter()
  const path = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  // Close the phone menu after tapping a link
  useEffect(() => { setMenuOpen(false) }, [path])

  // Until a real domain is connected, the shared Vercel address can't show
  // different stores by hostname. While you're in the admin, remember YOUR
  // store so the main website on this browser shows the store you're editing
  // (instead of the default store, which is why new products seemed missing).
  useEffect(() => {
    if (storeUrl.startsWith('/?store=')) {
      document.cookie = `${PREVIEW_COOKIE}=${encodeURIComponent(subdomain)}; path=/; max-age=86400; samesite=lax`
    }
  }, [storeUrl, subdomain])

  async function handleLogout() {
    setLoggingOut(true)
    await fetchJson('/api/auth/logout', { method: 'POST' }, 10000)
    document.cookie = `${PREVIEW_COOKIE}=; path=/; max-age=0`
    router.push('/login')
    router.refresh()
  }

  return (
    <AdminPathProvider value={adminPath}>
    <div className="min-h-screen bg-surface-50 lg:flex">
      {/* Desktop sidebar */}
      <div className="hidden lg:block w-56 shrink-0">
        <div className="sticky top-0 h-screen"><AdminSidebar /></div>
      </div>

      {/* Phone menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-64 max-w-[80%] shadow-xl">
            <AdminSidebar onNavigate={() => setMenuOpen(false)} />
            <button
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="absolute top-4 right-3 p-2 rounded-xl text-ink-muted hover:bg-surface-100"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar: always visible — store name, View Store, Log out */}
        {/* No backdrop blur on phones: the sticky bar would blur page content
            under it on every scroll frame. Solid tint there, glass on larger screens. */}
        <header className="sticky top-0 z-30 h-16 bg-surface-0/95 sm:bg-surface-0/80 sm:backdrop-blur-xl border-b border-surface-200 px-3 sm:px-6 flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="press lg:hidden p-2 -ml-1 rounded-xl text-ink-secondary hover:bg-surface-100"
          >
            <Menu size={20} />
          </button>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink-primary truncate">{storeName}</p>
            <p className="text-[11px] text-ink-muted truncate">{storeLabel}</p>
          </div>

          <a
            href={storeUrl}
            target="_blank"
            rel="noreferrer"
            className="press shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-ink-secondary hover:bg-surface-100 hover:text-ink-primary"
          >
            <ExternalLink size={15} />
            <span className="hidden sm:inline">View store</span>
          </a>
          <DarkModeToggle className="shrink-0 text-ink-secondary hover:bg-surface-100 hover:text-ink-primary" />
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="press shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            <LogOut size={15} />
            {loggingOut ? 'Logging out…' : 'Log out'}
          </button>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto w-full">
            <PlanNotice plan={plan} planExpiresAt={planExpiresAt} adminPath={adminPath} />
            {trialActive && <TrialNotice trialEndsAt={trialEndsAt} adminPath={adminPath} />}
            {proLocked && <ProLockedNotice adminPath={adminPath} />}
            {children}
          </div>
        </main>
      </div>
    </div>
    </AdminPathProvider>
  )
}
