import { notFound, redirect } from 'next/navigation'
import AdminShell from '@/components/admin/AdminShell'
import { supabaseServer } from '@/lib/supabase-server'
import { getOwnedStore } from '@/lib/ownedStore'
import { getCurrentStore } from '@/lib/currentStore'
import { getPublicStoreUrl } from '@/lib/storeUrl'
import { loadTrialSettings, trialWindowActive } from '@/lib/platformSettings'
import { isProLocked, effectivePlan } from '@/lib/plans'

export const dynamic = 'force-dynamic'

// The admin panel lives at /<adminPath>/..., and each merchant can rename
// that address (Settings -> Admin panel address). Any other first segment
// is a plain 404 — the panel doesn't reveal itself at the wrong address.
export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: { adminPath: string }
}) {
  const requested = decodeURIComponent(params.adminPath).toLowerCase()

  const { data: { user } } = await supabaseServer().auth.getUser()
  if (!user) {
    // Logged out: only point to the login page if this really is the
    // address of THIS store's admin panel. Anything else is just a 404.
    const hostStore = await getCurrentStore()
    if (hostStore && (hostStore.admin_path || 'admin') === requested) redirect('/login?redirect=/go-admin')
    notFound()
  }

  // Must own the store on this host, and be at that store's admin address
  const store = await getOwnedStore()
  if (!store || (store.admin_path || 'admin') !== requested) notFound()

  const storeUrl = getPublicStoreUrl(store.subdomain)
  const storeLabel = storeUrl.startsWith('http') ? storeUrl.replace(/^https?:\/\//, '') : `Store address: ${store.subdomain}`

  const trialSettings = await loadTrialSettings()
  // Trial is live only for stores in the current mode: 'all' = every store
  // without a paid plan; 'new' = stores with their own future trial end date.
  const trialLive = trialSettings.enabled && trialWindowActive(trialSettings)
  const storeIsFree = effectivePlan(store, false) === 'free'
  const trialActive = trialLive && storeIsFree && (trialSettings.mode === 'all' || (!!store.trial_ends_at && new Date(store.trial_ends_at).getTime() > Date.now()))
  const trialEndsAt = trialSettings.mode === 'all' ? (trialSettings.end_at ?? store.trial_ends_at ?? null) : (store.trial_ends_at ?? trialSettings.end_at ?? null)
  const proLocked = await isProLocked(store)

  return (
    <AdminShell
      storeName={store.store_name}
      subdomain={store.subdomain}
      storeUrl={storeUrl}
      storeLabel={storeLabel}
      adminPath={requested}
      plan={store.plan}
      planExpiresAt={store.plan_expires_at ?? null}
      trialEndsAt={trialEndsAt}
      trialActive={trialActive}
      proLocked={proLocked}
    >
      {children}
    </AdminShell>
  )
}
