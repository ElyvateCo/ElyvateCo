'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Package, Heart, LogOut, Mail, Calendar,
  Truck, MessageCircle, FileText, RotateCcw, ShieldCheck, ChevronRight,
} from 'lucide-react'
import { useAuth } from '@/lib/authContext'
import { useWishlist } from '@/lib/wishlistStore'
import { supabaseBrowser } from '@/lib/supabase'
import { useStoreId } from '@/lib/storeContext'
import DarkModeToggle from '@/components/store/DarkModeToggle'
import toast from 'react-hot-toast'

const supportLinks = [
  { href: '/track-order',     icon: Truck,         label: 'Track an Order',      hint: 'See where your parcel is' },
  { href: '/contact',         icon: MessageCircle, label: 'Contact Us',          hint: 'We reply within 24 hours' },
  { href: '/shipping-policy', icon: FileText,      label: 'Shipping Policy',     hint: 'Times and charges' },
  { href: '/returns-policy',  icon: RotateCcw,     label: 'Returns & Refunds',   hint: 'Start a return' },
  { href: '/privacy-policy',  icon: ShieldCheck,   label: 'Privacy Policy',      hint: 'How we use your data' },
]

export default function AccountPage() {
  const storeId = useStoreId()
  const { user, loading, signOut } = useAuth()
  const { items: wishlistItems, loading: wishlistLoading } = useWishlist()
  const router = useRouter()

  const [orderCount, setOrderCount] = useState<number | null>(null)

  useEffect(() => {
    if (!loading && !user) router.replace('/account/login')
  }, [user, loading, router])

  useEffect(() => {
    if (!user?.email || !storeId) return
    const sb = supabaseBrowser()
    sb.from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', storeId)
      .eq('customer_email', user.email)
      .then(({ count }) => setOrderCount(count ?? 0))
  }, [user, storeId])

  if (loading || !user) return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50">
      <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const displayName  = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Customer'
  const avatarLetter = displayName[0].toUpperCase()
  const joinedDate   = new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  async function handleSignOut() {
    await signOut()
    toast.success('Signed out')
    router.push('/')
  }

  return (
    <div className="min-h-screen bg-surface-50 section-pad pt-28 pb-24">
      <div className="container-xl max-w-3xl">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-brand-600 uppercase tracking-widest mb-2">My Account</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink-primary tracking-tight">Welcome back, {displayName.split(' ')[0]}</h1>
            <p className="text-sm text-ink-secondary mt-2">Your orders, saved items and support in one place.</p>
          </div>
          <DarkModeToggle className="bg-surface-0 border border-surface-200 hover:bg-surface-100 text-ink-primary shrink-0 shadow-card" />
        </div>

        {/* Profile card */}
        <div className="card overflow-hidden mb-8">
          <div className="relative h-24 bg-gradient-to-r from-brand-700 via-brand-600 to-brand-400">
            <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/15 blur-2xl" />
            <div className="absolute left-1/3 top-0 h-24 w-24 rounded-full bg-white/10 blur-xl" />
          </div>
          <div className="px-6 pb-6 sm:px-7 sm:pb-7">
            <div className="-mt-10 flex items-end justify-between gap-4">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white text-3xl font-display font-semibold shrink-0 ring-4 ring-surface-0 shadow-card">
                {avatarLetter}
              </div>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-surface-100 px-3 py-1.5 text-xs font-medium text-ink-secondary">
                <Calendar size={12} /> Member since {joinedDate}
              </span>
            </div>

            <div className="mt-4 min-w-0">
              <h2 className="font-display text-2xl font-semibold text-ink-primary truncate">{displayName}</h2>
              <p className="text-sm text-ink-secondary flex items-center gap-1.5 mt-1.5 truncate">
                <Mail size={13} className="shrink-0" /> {user.email}
              </p>
              <p className="text-xs text-ink-muted flex items-center gap-1.5 mt-1 sm:hidden">
                <Calendar size={12} className="shrink-0" /> Member since {joinedDate}
              </p>
            </div>

            <div className="mt-6 grid grid-cols-3 divide-x divide-surface-200 rounded-2xl border border-surface-200 bg-surface-50 overflow-hidden">
              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Orders</p>
                <p className="font-display text-xl font-semibold text-ink-primary mt-0.5">
                  {orderCount === null ? '—' : orderCount}
                </p>
              </div>
              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Saved items</p>
                <p className="font-display text-xl font-semibold text-ink-primary mt-0.5">
                  {wishlistLoading ? '—' : wishlistItems.length}
                </p>
              </div>
              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Member since</p>
                <p className="font-display text-xl font-semibold text-ink-primary mt-0.5 truncate">
                  {new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Primary actions */}
        <p className="text-xs font-semibold text-ink-muted uppercase tracking-widest mb-3 px-1">Your Account</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <Link href="/account/orders" className="card p-5 flex items-center gap-4 hover:border-brand-200 dark:hover:border-brand-500/40 group">
            <div className="w-12 h-12 bg-brand-50 dark:bg-brand-500/15 rounded-2xl flex items-center justify-center shrink-0 group-hover:bg-brand-100 dark:group-hover:bg-brand-500/25 transition-colors">
              <Package size={21} className="text-brand-600 dark:text-brand-300" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink-primary text-sm">Order History</p>
              <p className="text-xs text-ink-muted mt-0.5">
                {orderCount === null ? 'Loading…' : orderCount === 0 ? 'No orders yet' : `${orderCount} order${orderCount === 1 ? '' : 's'} placed`}
              </p>
            </div>
            <ChevronRight size={16} className="text-ink-muted shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <Link href="/wishlist" className="card p-5 flex items-center gap-4 hover:border-rose-200 dark:hover:border-rose-500/40 group">
            <div className="w-12 h-12 bg-rose-50 dark:bg-rose-500/15 rounded-2xl flex items-center justify-center shrink-0 group-hover:bg-rose-100 dark:group-hover:bg-rose-500/25 transition-colors">
              <Heart size={21} className="text-rose-500 dark:text-rose-300" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink-primary text-sm">Wishlist</p>
              <p className="text-xs text-ink-muted mt-0.5">
                {wishlistLoading ? 'Loading…' : wishlistItems.length === 0 ? 'No saved items' : `${wishlistItems.length} item${wishlistItems.length === 1 ? '' : 's'} saved`}
              </p>
            </div>
            <ChevronRight size={16} className="text-ink-muted shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Help & Support */}
        <p className="text-xs font-semibold text-ink-muted uppercase tracking-widest mb-3 px-1">Help &amp; Support</p>
        <div className="card divide-y divide-surface-100 mb-8 overflow-hidden">
          {supportLinks.map(({ href, icon: Icon, label, hint }) => (
            <Link key={href} href={href} className="flex items-center gap-4 px-5 py-4 hover:bg-surface-50 transition-colors group">
              <div className="w-10 h-10 bg-surface-100 rounded-xl flex items-center justify-center shrink-0 group-hover:bg-surface-200 transition-colors">
                <Icon size={17} className="text-ink-secondary" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="block text-sm font-medium text-ink-primary">{label}</span>
                <span className="block text-xs text-ink-muted mt-0.5">{hint}</span>
              </div>
              <ChevronRight size={16} className="text-ink-muted group-hover:translate-x-0.5 transition-transform" />
            </Link>
          ))}
        </div>

        {/* Sign out */}
        <button
          onClick={handleSignOut}
          className="card w-full flex items-center gap-3 px-5 py-4 text-red-500 dark:text-red-400 hover:bg-red-50/60 dark:hover:bg-red-500/10 transition-colors"
        >
          <div className="w-10 h-10 bg-red-50 dark:bg-red-500/15 rounded-xl flex items-center justify-center shrink-0">
            <LogOut size={16} />
          </div>
          <div className="text-left">
            <span className="block text-sm font-medium">Sign Out</span>
            <span className="block text-xs text-ink-muted">Log out on this device</span>
          </div>
        </button>
      </div>
    </div>
  )
}
