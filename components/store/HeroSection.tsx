import Link from 'next/link'
import Image from 'next/image'
import { HeroSection as HeroType } from '@/lib/supabase'
import type { HeroVariant } from '@/lib/themes/types'
import TextMorph from './TextMorph'

type Props = {
  hero: HeroType | null
  /** Which layout to draw — comes from the active theme. */
  variant?: HeroVariant
  /** Small label above the headline (Classic keeps its original "New Collection"). */
  eyebrow?: string | null
  /** Used for the placeholder when the store has no hero picture yet. */
  storeName?: string
}

// Desktop + mobile media layers (video wins over image), exactly as before.
// Every variant reuses this so the merchant's pictures/videos from Admin → Hero
// show up in whichever theme is active.
function HeroMedia({ hero, sizes = '100vw' }: { hero: HeroType | null; sizes?: string }) {
  const bgImage       = hero?.bg_image        ?? null
  const bgImageMobile = hero?.bg_image_mobile || bgImage
  const bgVideo       = hero?.bg_video        || null
  const bgVideoMobile = hero?.bg_video_mobile || bgVideo

  return (
    <>
      <div className="hidden sm:block absolute inset-0">
        {bgVideo ? (
          <video src={bgVideo} poster={bgImage ?? undefined} autoPlay muted loop playsInline
            className="absolute inset-0 w-full h-full object-cover object-center" />
        ) : bgImage ? (
          <Image src={bgImage} alt="" fill priority sizes={sizes} className="object-cover object-center" />
        ) : null}
      </div>
      <div className="sm:hidden absolute inset-0">
        {bgVideoMobile ? (
          <video src={bgVideoMobile} poster={bgImageMobile ?? undefined} autoPlay muted loop playsInline
            className="absolute inset-0 w-full h-full object-cover object-center" />
        ) : bgImageMobile ? (
          <Image src={bgImageMobile} alt="" fill priority sizes={sizes} className="object-cover object-center" />
        ) : null}
      </div>
    </>
  )
}

export default function HeroSection({ hero, variant = 'immersive', eyebrow = null, storeName = '' }: Props) {
  const headline    = hero?.headline    ?? 'Elevate Your Space'
  const subheadline = hero?.subheadline ?? 'Premium ambient lighting & projection gadgets that transform any room into an experience.'
  const ctaText     = hero?.cta_text    ?? 'Shop Now'
  const ctaLink     = hero?.cta_link    ?? '/products'
  const hasMedia    = !!(hero?.bg_image || hero?.bg_video || hero?.bg_image_mobile || hero?.bg_video_mobile)

  // Optional animated headline: admin enters 2+ words/phrases (one per
  // line) in /admin/hero, and they morph one into the next instead of
  // showing a static headline. Falls back to the plain headline otherwise.
  const morphWords = (hero?.headline_morph_words ?? '')
    .split(/\r?\n/)
    .map(w => w.trim())
    .filter(Boolean)
  const title = morphWords.length >= 2 ? <TextMorph words={morphWords} /> : headline

  // A friendly stand-in so a store with no picture yet still looks designed.
  const placeholder = (
    <div className="absolute inset-0 bg-gradient-to-br from-brand-200 via-brand-100 to-brand-50 flex items-center justify-center">
      <span className="font-display text-[9rem] leading-none text-brand-600/15 select-none" aria-hidden="true">
        {(storeName || headline).trim().charAt(0).toUpperCase()}
      </span>
    </div>
  )

  // ── split: text beside a framed picture (Bloom, Pop) ────────────────────
  if (variant === 'split') {
    return (
      <section className="pt-16 bg-surface-50">
        <div className="container-xl section-pad py-8 sm:py-12 lg:py-16 grid lg:grid-cols-[1.05fr_0.95fr] gap-8 lg:gap-14 items-center">
          <div className="order-2 lg:order-1">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.05] text-ink-primary mb-5 break-words">
              {title}
            </h1>
            <p className="text-ink-secondary text-base sm:text-lg leading-relaxed mb-8 max-w-md">{subheadline}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href={ctaLink} className="btn-primary !px-8 !py-3.5">{ctaText}</Link>
              {ctaLink !== '/products' && <Link href="/products" className="btn-outline !px-8 !py-3.5">Browse all</Link>}
            </div>
          </div>
          <div className="order-1 lg:order-2 card overflow-hidden relative aspect-[4/3] lg:aspect-[4/5] lg:max-h-[560px] w-full">
            {hasMedia ? <HeroMedia hero={hero} sizes="(max-width: 1024px) 100vw, 45vw" /> : placeholder}
          </div>
        </div>
      </section>
    )
  }

  // ── editorial: tall photo bleeding to the edge, quiet text column (Atelier) ──
  if (variant === 'editorial') {
    return (
      <section className="pt-16">
        <div className="grid lg:grid-cols-12 lg:min-h-[620px]">
          <div className="lg:col-span-5 order-2 lg:order-1 flex flex-col justify-center px-6 sm:px-10 lg:px-16 py-12 lg:py-20">
            <span className="block w-12 h-px bg-ink-primary mb-8" aria-hidden="true" />
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.04] text-ink-primary mb-6 break-words">
              {title}
            </h1>
            <p className="text-ink-secondary text-base leading-relaxed mb-9 max-w-sm">{subheadline}</p>
            <Link
              href={ctaLink}
              className="press self-start text-ink-primary text-sm font-semibold underline decoration-1 underline-offset-[10px] hover:decoration-2 hover:text-brand-600"
            >
              {ctaText}
            </Link>
          </div>
          <div className="lg:col-span-7 order-1 lg:order-2 relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto bg-surface-100 overflow-hidden">
            {hasMedia ? <HeroMedia hero={hero} sizes="(max-width: 1024px) 100vw, 58vw" /> : placeholder}
          </div>
        </div>
      </section>
    )
  }

  // ── minimal: words first, picture (if any) sits quietly underneath (Mono) ──
  if (variant === 'minimal') {
    return (
      <section className="pt-16">
        <div className="container-xl section-pad pt-14 pb-10 sm:pt-24 sm:pb-14">
          <h1 className="font-display text-5xl sm:text-7xl lg:text-8xl font-semibold leading-[0.96] text-ink-primary max-w-4xl break-words">
            {title}
          </h1>
          <div className="mt-8 sm:mt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-t border-surface-200 pt-6">
            <p className="text-ink-secondary text-base leading-relaxed max-w-md">{subheadline}</p>
            <Link href={ctaLink} className="btn-primary self-start shrink-0">{ctaText}</Link>
          </div>
        </div>
        {hasMedia && (
          <div className="container-xl section-pad pb-4">
            <div className="relative aspect-[4/3] sm:aspect-[16/7] overflow-hidden bg-surface-100">
              <HeroMedia hero={hero} sizes="100vw" />
            </div>
          </div>
        )}
      </section>
    )
  }

  // ── band: a compact promo banner inside the page width (Volt, Harvest) ──
  if (variant === 'band') {
    return (
      <section className="pt-16">
        <div className="container-xl section-pad pt-4 sm:pt-6">
          <div className="relative overflow-hidden rounded-3xl bg-brand-800 min-h-[300px] sm:min-h-[380px] flex items-center">
            <HeroMedia hero={hero} sizes="(max-width: 1280px) 100vw, 1280px" />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-900/90 via-brand-900/55 to-brand-900/5" />
            <div className="relative z-10 p-7 sm:p-12 max-w-xl text-white">
              <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.08] mb-4 break-words">{title}</h1>
              <p className="text-white/80 text-sm sm:text-base leading-relaxed mb-7 max-w-md">{subheadline}</p>
              <Link href={ctaLink} className="btn-primary !px-8 !py-3.5 !bg-surface-0 !text-ink-primary hover:!bg-surface-0/90">{ctaText}</Link>
            </div>
          </div>
        </div>
      </section>
    )
  }

  // ── immersive: the original full-screen hero (Classic, Noir) ─────────────
  return (
    <section className="relative w-full aspect-[5/6] sm:aspect-[16/10] lg:aspect-[21/9] max-h-[620px] overflow-hidden rounded-b-[var(--hero-r,2rem)] sm:rounded-b-[var(--hero-r-sm,3rem)] bg-[#070a0f]">
      <HeroMedia hero={hero} />

      {/* Subtle darkening for text legibility */}
      <div className="absolute inset-0 bg-black/25" />

      {/* Centered content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
        {eyebrow && (
          <span className="text-brand-300 text-xs font-semibold tracking-[0.2em] uppercase mb-4">{eyebrow}</span>
        )}
        <h1 className="font-display text-4xl sm:text-5xl lg:text-7xl font-semibold text-white leading-[1.1] mb-4 max-w-2xl">
          {morphWords.length >= 2 ? <TextMorph words={morphWords} color="#fff" /> : headline}
        </h1>
        <p className="hidden sm:block text-white/70 text-sm sm:text-base leading-relaxed mb-8 max-w-md">
          {subheadline}
        </p>
        <Link
          href={ctaLink}
          className="bg-surface-0 text-ink-primary px-8 py-3.5 rounded-full font-semibold text-sm
                     hover:scale-105 active:scale-95 transition-transform duration-200 shadow-xl mt-2 sm:mt-0"
        >
          {ctaText}
        </Link>
      </div>
    </section>
  )
}
