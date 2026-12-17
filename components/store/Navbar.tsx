'use client'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { ShoppingCart, Search, User, LogOut, Package, ChevronDown } from 'lucide-react'
import NotificationBell from './NotificationBell'
import { LiquidGlass } from '@/components/ui/liquid-glass'
import { useCart } from '@/lib/cartStore'
import { useAuth } from '@/lib/authContext'
import { useStoreTheme } from '@/lib/storeThemeContext'

// Pages where navbar is always solid (no transparent hero)
const SOLID_PAGES = ['/products', '/search', '/wishlist', '/cart', '/checkout', '/account', '/track-order', '/contact', '/shipping-policy', '/returns-policy', '/privacy-policy']

// The header is always 4rem tall and fixed to the top in EVERY theme, so page
// content (which is padded to clear it) never shifts when a theme changes.
//   floating  – transparent over the hero, turns solid on scroll (the original)
//   bar       – always solid, logo + links on the left, icons on the right
//   centered  – always solid, links left, logo in the middle, icons right
export default function Navbar() {
  const { theme, brand } = useStoreTheme()
  const variant = theme.layout.nav
  const [scrolled, setScrolled]        = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const { items } = useCart()
  const { user, loading, signOut } = useAuth()
  const router      = useRouter()
  const pathname    = usePathname()
  const userMenuRef = useRef<HTMLDivElement>(null)
  const count       = items.reduce((a, b) => a + b.quantity, 0)

  // Force solid on pages that don't have a hero background
  const alwaysSolid = SOLID_PAGES.some(p => pathname.startsWith(p))

  useEffect(() => {
    // One check per frame, and only when the 20px line is actually crossed,
    // so scrolling never re-renders the header for nothing.
    let raf = 0
    let last = window.scrollY > 20
    setScrolled(last)
    const check = () => {
      raf = 0
      const next = window.scrollY > 20
      if (next !== last) { last = next; setScrolled(next) }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf) }
  }, [])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // A transparent header (white text) is only readable over the dark full-screen
  // hero. With any other hero layout it would vanish into a light background, so
  // "floating" quietly becomes a solid header there — whatever the theme says.
  const overHero = variant === 'floating' && theme.layout.hero === 'immersive'
  const solidVariant = variant !== 'floating'            // bar / centered: bordered, always solid
  const light = !overHero || scrolled || alwaysSolid

  async function handleSignOut() {
    setUserMenuOpen(false)
    await signOut()
    router.push('/')
    router.refresh()
  }

  const displayName  = user?.user_metadata?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Account'
  const avatarLetter = (user?.user_metadata?.full_name || user?.email || 'U')[0].toUpperCase()

  const linkCls = `text-sm transition-colors ${light ? 'text-ink-secondary hover:text-ink-primary' : 'text-white/80 hover:text-white'}`
  const iconCls = `press p-2 rounded-xl ${light ? 'hover:bg-surface-100 text-ink-primary' : 'hover:bg-white/10 text-white'}`

  const logo = (
    <Link
      href="/"
      aria-label={brand.name}
      className={`press inline-flex items-center font-display text-2xl font-semibold tracking-tight transition-colors ${
        light ? 'text-ink-primary' : 'text-white'
      }`}
    >
      {brand.logoVideoUrl
        ? <video src={brand.logoVideoUrl} aria-label={brand.name} className="h-12 w-auto max-w-[220px] object-contain"
            autoPlay muted loop playsInline />
        : brand.logoUrl
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={brand.logoUrl} alt={brand.name} className="h-8 w-auto max-w-[160px] object-contain" />
          : <span className="truncate max-w-[180px]">{brand.name}</span>}
    </Link>
  )

  const links = (
    <>
      <Link href="/" className={linkCls}>Home</Link>
      <Link href="/products" className={linkCls}>Products</Link>
      <Link href="/wishlist" className={linkCls}>Favorites</Link>
    </>
  )

  const actions = (
    <div className="flex items-center gap-2">
      <NotificationBell light={light} />

      {/* Search — lives in the top bar on all screen sizes (the mobile bottom nav uses that slot for Favorites) */}
      <Link href="/search" aria-label="Search" className={iconCls}>
        <Search size={20} />
      </Link>

      <Link href="/cart" aria-label="Cart" className={`relative ${iconCls}`}>
        <ShoppingCart size={20} />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-brand-600 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center font-medium">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </Link>

      {/* User menu — desktop only */}
      {!loading && (
        <div className="hidden md:block relative" ref={userMenuRef}>
          {user ? (
            <>
              <button
                onClick={() => setUserMenuOpen(o => !o)}
                aria-expanded={userMenuOpen}
                className={`press flex items-center gap-2 px-3 py-1.5 rounded-xl ${light ? 'hover:bg-surface-100' : 'hover:bg-white/10'}`}
              >
                <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {avatarLetter}
                </div>
                <span className={`text-sm font-medium ${light ? 'text-ink-primary' : 'text-white'}`}>{displayName}</span>
                <ChevronDown size={14} className={`${light ? 'text-ink-muted' : 'text-white/70'} ${userMenuOpen ? 'rotate-180' : ''} transition-transform`} />
              </button>

              {userMenuOpen && (
                <div className="theme-pop absolute right-0 top-full mt-2 w-48 bg-surface-0 rounded-2xl shadow-hover border border-surface-200 overflow-hidden py-1 origin-top-right">
                  <div className="px-4 py-2.5 border-b border-surface-100">
                    <p className="text-xs font-semibold text-ink-primary truncate">{user.email}</p>
                  </div>
                  <Link href="/account" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink-secondary hover:bg-surface-50 hover:text-ink-primary transition-colors">
                    <User size={15} /> My Account
                  </Link>
                  <Link href="/account/orders" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink-secondary hover:bg-surface-50 hover:text-ink-primary transition-colors">
                    <Package size={15} /> Order History
                  </Link>
                  <button onClick={handleSignOut} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors">
                    <LogOut size={15} /> Sign Out
                  </button>
                </div>
              )}
            </>
          ) : (
            <Link href="/account/login" className={`press flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-medium ${
              light ? 'text-ink-primary hover:bg-surface-100' : 'text-white/90 hover:bg-white/10'
            }`}>
              <User size={16} /> Sign In
            </Link>
          )}
        </div>
      )}
    </div>
  )

  // The floating header becomes a pill of liquid glass once it has a
  // background (scrolled, or on pages without a hero). Over a dark hero it
  // stays transparent so white links stay readable.
  const floatingGlass = !solidVariant && light
  const navH = floatingGlass ? 'h-[52px]' : 'h-16'

  const navContent = variant === 'centered' ? (
    // Phones: logo left, icons right (there isn't room to center). md and up: logo truly centered.
    <nav className={`container-xl section-pad ${navH} flex items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]`}>
      <div className="hidden md:flex items-center gap-7">{links}</div>
      <div className="min-w-0 md:justify-self-center">{logo}</div>
      <div className="md:justify-self-end">{actions}</div>
    </nav>
  ) : variant === 'bar' ? (
    <nav className={`container-xl section-pad ${navH} flex items-center justify-between gap-4`}>
      <div className="flex items-center gap-10 min-w-0">
        {logo}
        <div className="hidden md:flex items-center gap-7">{links}</div>
      </div>
      {actions}
    </nav>
  ) : (
    <nav className={`container-xl section-pad ${navH} flex items-center justify-between`}>
      {logo}
      <div className="hidden md:flex items-center gap-8">{links}</div>
      {actions}
    </nav>
  )

  return (
    <header
      style={{ top: 'var(--announce-h, 0px)' }}
      className={`fixed inset-x-0 z-50 transition-all duration-300 ${
      floatingGlass
        ? 'px-3 sm:px-4 pt-1.5'
        : solidVariant
          ? 'store-nav bg-surface-0/95 backdrop-blur-md border-b border-surface-200'
          : light ? 'bg-surface-0/90 backdrop-blur-md shadow-sm' : 'bg-transparent'
    }`}>
      {floatingGlass ? (
        <LiquidGlass
          radius={26}
          bevelDepth={14}
          scale={34}
          aberration={3}
          frost={0.35}
          tint={0.78}
          tintCssVar="--color-surface-0"
          fallbackClassName="bg-surface-0/85 backdrop-blur-xl"
          opaqueClassName="bg-surface-0"
          className="store-nav border border-black/[0.06] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.18)] dark:border-white/10"
        >
          {navContent}
        </LiquidGlass>
      ) : navContent}
    </header>
  )
}
