import { ROOT_DOMAIN } from '@/lib/rootDomain'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import {
  Store, LayoutDashboard, Wallet, Globe, Smartphone, Palette,
  ArrowRight, Check, ChevronDown, ShieldCheck, Truck, BarChart3, Heart, type LucideIcon,
} from 'lucide-react'
import HeroArt from '@/components/landing/HeroArt'
import HeroClouds from '@/components/landing/HeroClouds'
import WaterReveal from '@/components/landing/WaterReveal'
import LiveStoreDemo from '@/components/landing/LiveStoreDemo'
import FloatingCharacter from '@/components/landing/FloatingCharacter'
import HowItWorks from '@/components/landing/HowItWorks'
import ScrollMorphSection from '@/components/landing/ScrollMorphSection'
import FloatingJellyAgent from '@/components/landing/FloatingJellyAgent'
import Reveal from '@/components/landing/Reveal'
import ScrollProgress from '@/components/landing/ScrollProgress'
import JellyIntro from '@/components/landing/JellyIntro'
import JellyHero from '@/components/landing/JellyHero'
import HeroRoleSubtitle from '@/components/landing/HeroRoleSubtitle'
import { DEFAULT_HERO_ROLE, DEFAULT_HERO_ROLE_VARS } from '@/lib/heroRoles'
import JellyNavLinks from '@/components/landing/JellyNavLinks'
import DarkModeToggle from '@/components/store/DarkModeToggle'
import { supabaseServer } from '@/lib/supabase-server'
import { getOwnedStore } from '@/lib/ownedStore'
import { loadLanding } from '@/lib/landing'
import { loadPaymentSettings } from '@/lib/platformSettings'
import type { IconKey } from '@/lib/landingDefaults'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Elyvate — Launch your online store in minutes',
  description:
    'Elyvate helps sellers in Bangladesh build a real online store — manage products and orders, and get paid with local payment methods.',
}

// Runs before first paint on the platform landing. On the first visit of a
// session it adds `ji-on` to <html>, which shows the jelly intro curtain
// (component: components/landing/JellyIntro.tsx). Reduced-motion visitors
// skip it. The 5s timeout is a safety net: if JS never hydrates, the class is
// removed and the page stays usable.
const JELLY_INTRO_SCRIPT =
  "(function(){try{if(sessionStorage.getItem('elyvate_jelly_intro'))return;if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;var h=document.documentElement;h.classList.add('ji-on');setTimeout(function(){h.classList.remove('ji-on')},5000)}catch(e){}})();"

// Preview-mode storefront link (see middleware.ts) — becomes a real
// subdomain automatically once NEXT_PUBLIC_ROOT_DOMAIN is set.
function storeLink(subdomain: string): string {
  const root = ROOT_DOMAIN
  return root ? `https://${subdomain}.${root}` : `/?store=${subdomain}`
}

const ICONS: Record<IconKey, LucideIcon> = {
  store: Store, dashboard: LayoutDashboard, wallet: Wallet, globe: Globe, phone: Smartphone,
  palette: Palette, shield: ShieldCheck, truck: Truck, chart: BarChart3, heart: Heart,
}

export default async function PlatformLandingPage() {
  const { data: { user } } = await supabaseServer().auth.getUser()
  const store = user ? await getOwnedStore() : null
  const c = await loadLanding()   // text edited in the main admin → Landing page
  const paymentsOpen = (await loadPaymentSettings()).enabled   // false = paid plans are coming soon

  // Signed-in merchant: swap every "log in / sign up" prompt for direct
  // links into their own store, instead of asking them to sign up again.
  const primaryHref  = store ? '/go-admin' : '/signup'
  const primaryLabel = store ? 'Go to admin panel' : 'Start your free store'

  return (
    <div
      data-hero-page=""
      data-hero-role={String(DEFAULT_HERO_ROLE)}
      style={DEFAULT_HERO_ROLE_VARS as CSSProperties}
      className="min-h-screen bg-surface-0 text-ink-primary"
    >
      <script dangerouslySetInnerHTML={{ __html: JELLY_INTRO_SCRIPT }} />
      <JellyIntro />
      <ScrollProgress />

      {/* ── Top bar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 bg-surface-0/95 sm:bg-surface-0/90 sm:backdrop-blur border-b border-surface-200">
        <div className="container-xl section-pad h-16 flex items-center justify-between">
          <Link href="/" className="jelly-press rounded-lg font-display text-xl font-semibold">Elyvate</Link>

          <JellyNavLinks className="hidden md:flex gap-1" />

          <div className="flex items-center gap-1.5 sm:gap-2">
            <DarkModeToggle className="shrink-0 text-ink-secondary hover:bg-surface-100 hover:text-ink-primary" />
            {store ? (
              <>
                <Link href={storeLink(store.subdomain)} className="jelly-press rounded-full text-sm font-medium px-3 py-2 text-ink-secondary hover:text-ink-primary">
                  My store
                </Link>
                <Link href="/go-admin" className="btn-primary !px-4 !py-2">Admin panel</Link>
              </>
            ) : user ? (
              <Link href="/onboarding" className="btn-primary !px-4 !py-2">Finish setup</Link>
            ) : (
              <>
                <Link href="/login" className="jelly-press rounded-full text-sm font-medium px-3 py-2 text-ink-secondary hover:text-ink-primary">
                  Log in
                </Link>
                <Link href="/signup" className="btn-primary !px-4 !py-2">Start free</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────── */}
      <WaterReveal
        background={
          <>
            <HeroClouds />
            <HeroArt />
          </>
        }
      >
        <div className="relative z-10 container-xl max-w-3xl text-center">
          <span className="rise-in inline-flex items-center text-xs font-medium bg-surface-0/80 backdrop-blur text-ink-secondary border border-surface-200 px-3 py-1 rounded-full mb-4 sm:mb-6 shadow-xs">
            {c.hero.badge}
          </span>
          <h1 className="rise-in font-display text-4xl sm:text-5xl md:text-6xl font-semibold leading-tight" style={{ animationDelay: '90ms' }}>
            {c.hero.headline} <span className="text-gradient-brand">{c.hero.highlight}</span>
          </h1>
          <HeroRoleSubtitle defaultSubtitle={c.hero.subtitle} />

          <JellyHero />

          {store && (
            <div className="mt-8">
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href={primaryHref} className="btn-primary inline-flex items-center justify-center gap-2 !px-8 !py-4">
                  {primaryLabel} <ArrowRight size={16} />
                </Link>
                <a href="#how" className="btn-outline inline-flex items-center justify-center !px-8 !py-4">
                  See how it works
                </a>
              </div>
            </div>
          )}

          {c.hero.chips.length > 0 && (
            <div className="rise-in mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-ink-secondary" style={{ animationDelay: '260ms' }}>
              <span className="text-ink-muted">Get paid with</span>
              {c.hero.chips.map(m => (
                <span key={m} className="font-medium bg-surface-0 border border-surface-200 px-3 py-1 rounded-full shadow-xs">{m}</span>
              ))}
            </div>
          )}
          {c.hero.note && <p className="mt-3 text-xs text-ink-muted">{c.hero.note}</p>}
        </div>
      </WaterReveal>

      {!store && (
        <section id="demo" className="section-pad pb-16 md:pb-24">
          <Reveal className="container-xl max-w-4xl">
            <LiveStoreDemo rootDomain="elyvateco.com" />
          </Reveal>
        </section>
      )}

      {/* Floating 2D character (overlay) */}
      <FloatingCharacter />
      <FloatingJellyAgent />

      {/* ── Features ────────────────────────────────────────────── */}
      {c.features.show && (
        <section id="features" className="anchor-offset section-pad py-16 md:py-20 bg-surface-50">
          <div className="container-xl">
            <Reveal className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="font-display text-3xl md:text-4xl font-semibold">{c.features.title}</h2>
              {c.features.subtitle && <p className="mt-3 text-ink-secondary">{c.features.subtitle}</p>}
            </Reveal>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {c.features.items.map(({ icon, title, text, badge }, i) => {
                const Icon = ICONS[icon] ?? Store
                return (
                  <Reveal key={title} delay={i * 70}>
                    <div className="card group h-full p-6 transition duration-300 hover:-translate-y-1 hover:border-surface-300">
                      <div className="mb-4 flex items-start justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-600 ring-1 ring-brand-100 transition-transform duration-300 group-hover:scale-105">
                          <Icon size={20} />
                        </div>
                        {badge && (
                          <span className="rounded-full bg-surface-100 px-2.5 py-1 text-[11px] font-medium text-ink-secondary">{badge}</span>
                        )}
                      </div>
                      <h3 className="mb-1.5 font-semibold">{title}</h3>
                      <p className="text-sm leading-relaxed text-ink-secondary">{text}</p>
                    </div>
                  </Reveal>
                )
              })}
            </div>
          </div>
        </section>
      )}

      <ScrollMorphSection />

      {/* ── How it works ────────────────────────────────────────── */}
      {c.how.show && (
        <section id="how" className="anchor-offset section-pad py-16 md:py-20">
          <div className="container-xl max-w-4xl">
            <Reveal>
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-center mb-12">{c.how.title}</h2>
              <HowItWorks steps={c.how.steps.map((st, i) => ({ n: String(i + 1), ...st }))} />
            </Reveal>
          </div>
        </section>
      )}

      {/* ── Pricing ─────────────────────────────────────────────── */}
      {c.pricing.show && (
        <section id="pricing" className="anchor-offset section-pad py-16 md:py-20 bg-surface-50">
          <div className="container-xl max-w-5xl">
            <Reveal className="text-center mb-12">
              <h2 className="font-display text-3xl md:text-4xl font-semibold">{c.pricing.title}</h2>
              {c.pricing.subtitle && <p className="mt-3 text-ink-secondary">{c.pricing.subtitle}</p>}
            </Reveal>

            {!paymentsOpen && (
              <Reveal>
                <div className="rounded-3xl border border-brand-200 bg-gradient-to-r from-brand-50 via-surface-0 to-amber-50 p-6 md:p-7 mb-9 text-center">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide bg-brand-600 text-white px-3 py-1 rounded-full">
                    Coming soon
                  </span>
                  <p className="font-display text-2xl font-semibold mt-3">Every Pro feature is free during our launch</p>
                  <p className="text-sm text-ink-secondary mt-1 max-w-xl mx-auto">
                    Paid plans are coming soon. Create your store now and use the premium themes, background videos and more at no cost. When paid plans open, you will see the price here first.
                  </p>
                </div>
              </Reveal>
            )}

            <div className={`grid gap-5 ${c.pricing.plans.length >= 3 ? 'md:grid-cols-3' : c.pricing.plans.length === 2 ? 'md:grid-cols-2 max-w-3xl mx-auto' : 'max-w-md mx-auto'}`}>
              {c.pricing.plans.map((plan, i) => (
                <Reveal key={plan.name} delay={i * 80}>
                  <div className={`card relative flex h-full flex-col p-8 transition duration-300 hover:-translate-y-1 ${plan.highlight ? 'ring-2 ring-brand-600 shadow-lift' : ''}`}>
                    {plan.highlight && (
                      <span className="pointer-events-none absolute inset-x-0 top-0 h-1 rounded-t-3xl bg-[linear-gradient(90deg,rgb(var(--color-brand-500)),rgb(var(--color-brand-300)))]" />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-lg">{plan.name}</h3>
                      {plan.tag && <span className="text-[11px] font-medium bg-brand-50 text-brand-700 px-2.5 py-1 rounded-full">{plan.tag}</span>}
                    </div>
                    <p className="font-display text-4xl font-semibold mt-2 mb-6">{plan.price}</p>
                    <ul className="space-y-3 mb-8">
                      {plan.features.map(f => (
                        <li key={f} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                          <Check size={16} className="text-brand-600 mt-0.5 shrink-0" /> {f}
                        </li>
                      ))}
                    </ul>
                    <Link href="/signup" className={`${plan.highlight ? 'btn-primary' : 'btn-outline'} mt-auto block text-center`}>{plan.cta}</Link>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Questions ───────────────────────────────────────────── */}
      {c.faq.show && (
        <section id="faq" className="section-pad py-16 md:py-20">
          <div className="container-xl max-w-2xl">
            <Reveal className="text-center mb-8">
              <h2 className="font-display text-3xl md:text-4xl font-semibold">{c.faq.title}</h2>
            </Reveal>
            <div className="space-y-3">
              {c.faq.items.map(({ q, a }, i) => (
                <Reveal key={q} delay={i * 50}>
                  <details className="group card p-5 transition-colors duration-300 hover:border-surface-300">
                    <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-semibold">
                      {q}
                      <ChevronDown size={18} className="shrink-0 text-ink-muted transition-transform duration-300 group-open:rotate-180" />
                    </summary>
                    <p className="mt-3 text-sm text-ink-secondary leading-relaxed">{a}</p>
                  </details>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Final call to action ────────────────────────────────── */}
      <section id="cta" className="section-pad py-16 md:py-24">
        <Reveal className="container-xl max-w-2xl text-center">
          <h2 className="font-display text-3xl md:text-4xl font-semibold">
            {store ? c.cta.storeTitle : c.cta.title}
          </h2>
          <p className="mt-3 text-ink-secondary">
            {store ? c.cta.storeText : c.cta.text}
          </p>
          <Link href={primaryHref} className="btn-primary inline-flex items-center gap-2 mt-8 !px-8 !py-4">
            {primaryLabel} <ArrowRight size={16} />
          </Link>
        </Reveal>
      </section>

      {/* ── Footer ──────────────────────────────────────────────── */}
      <footer className="section-pad py-8 border-t border-surface-200">
        <div className="container-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-ink-muted">
          <span>© {new Date().getFullYear()} Elyvate. All rights reserved.</span>
          <div className="flex flex-wrap justify-center gap-5">
            <Link href="/terms" className="hover:text-ink-primary">Terms</Link>
            <Link href="/privacy" className="hover:text-ink-primary">Privacy</Link>
            <Link href="/refund-policy" className="hover:text-ink-primary">Refunds</Link>
            <Link href="/acceptable-use" className="hover:text-ink-primary">Acceptable use</Link>
            {store ? (
              <Link href="/go-admin" className="hover:text-ink-primary">Admin panel</Link>
            ) : (
              <>
                <Link href="/login" className="hover:text-ink-primary">Log in</Link>
                <Link href="/signup" className="hover:text-ink-primary">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}
