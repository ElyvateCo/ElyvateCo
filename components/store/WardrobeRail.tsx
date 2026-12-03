'use client'
import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { X, ShoppingBag, Star } from 'lucide-react'
import toast from 'react-hot-toast'
import type { Product } from '@/lib/supabase'
import { useCart } from '@/lib/cartStore'
import { formatPrice } from '@/lib/money'

// The wardrobe rail: featured products hang from hangers on one bar. Hover (or
// keyboard focus) brings a garment forward and dims its neighbours; click (or
// tap) unfolds a product card. The stage is always warm paper — a photo studio
// — so white-background product photos drop their background with
// mix-blend-multiply and look like cut-outs on any theme, light or dark.

const MAX_ON_RAIL = 10
const STAGE = '#F5F1EA'
const INK = '#16130F'
const MUTED = '#7A7365'
const RAIL = '#2A241F'
const TAG_BG = '#EADFCD'

function Hanger({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 46" className={className} aria-hidden="true" fill="none">
      <path
        d="M60 21 9 41h102L60 21Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M60 21V13a6.5 6.5 0 1 1 6.5-6.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function WardrobeRail({ products }: { products: Product[] }) {
  const { addItem } = useCart()

  // Starred products first; if the merchant hasn't starred anything yet, the
  // newest pieces hang on the rail instead — so adding a t-shirt always puts it
  // here. Oldest on the left, newest on the right, so new stock arrives at the
  // right end of the rail.
  const items = useMemo(() => {
    const featured = products.filter(p => p.is_featured)
    return (featured.length > 0 ? featured : products)
      .slice()
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .slice(-MAX_ON_RAIL)
  }, [products])

  const [active, setActive] = useState<number | null>(null)
  const [unfolded, setUnfolded] = useState<Product | null>(null)

  useEffect(() => {
    if (!unfolded) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setUnfolded(null) }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [unfolded])

  if (items.length === 0) return null

  const shown = unfolded ?? (active != null ? items[active] : null)
  const soldOut = unfolded?.stock_status === 'out_of_stock'

  function handleAddToCart() {
    if (!unfolded) return
    addItem(unfolded)
    toast.success(`${unfolded.name} added to cart!`)
  }

  return (
    <section className="section-pad pt-10 sm:pt-14">
      <div className="container-xl">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
              {items.some(p => p.is_featured) ? 'Featured pieces' : 'Latest pieces'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary">
              On the rail
            </h2>
          </div>
          <Link
            href="/products"
            className="text-sm font-medium text-ink-primary underline shrink-0 hover:text-brand-600"
          >
            View all
          </Link>
        </div>

        {/* The stage. Fixed warm paper so the blend works on every theme. */}
        <div className="relative rounded-[28px] overflow-hidden" style={{ backgroundColor: STAGE }}>
          <div className="overflow-x-auto scrollbar-hide snap-x snap-mandatory">
            <div className="relative flex items-end gap-1 sm:gap-2 px-5 sm:px-8 pt-6 pb-4 min-w-max sm:min-w-0 sm:w-full sm:justify-center">
              {/* The rail itself */}
              <div
                aria-hidden
                className="pointer-events-none absolute left-4 right-4 sm:left-8 sm:right-8 top-[30px] h-[3px] rounded-full"
                style={{ backgroundColor: RAIL }}
              />
              <div aria-hidden className="pointer-events-none absolute left-3 sm:left-7 top-[24px] h-3 w-3 rounded-full" style={{ backgroundColor: RAIL }} />
              <div aria-hidden className="pointer-events-none absolute right-3 sm:right-7 top-[24px] h-3 w-3 rounded-full" style={{ backgroundColor: RAIL }} />

              {items.map((product, i) => {
                const isActive = unfolded ? unfolded.id === product.id : active === i
                const dim = active != null && active !== i && !unfolded
                const image = product.images?.[0]
                return (
                  <button
                    key={product.id}
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => setUnfolded(product)}
                    aria-label={`${product.name}, ${formatPrice(product.price)}. Open details`}
                    className="group relative shrink-0 w-[92px] sm:w-[122px] snap-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2A241F] focus-visible:ring-offset-[#F5F1EA] transition-opacity duration-300"
                    style={{ opacity: dim ? 0.45 : 1 }}
                  >
                    <div
                      className="origin-bottom transition-transform duration-300 ease-out will-change-transform group-hover:-translate-y-1.5 group-hover:scale-[1.06]"
                      style={{ transform: isActive ? 'translateY(-6px) scale(1.06)' : undefined }}
                    >
                      <Hanger className="mx-auto h-8 w-[86px] sm:w-[104px]" />
                      <div className="relative -mt-2.5 h-[120px] sm:h-[156px]">
                        {image ? (
                          <Image
                            src={image}
                            alt={product.name}
                            fill
                            sizes="(max-width: 640px) 92px, 122px"
                            className="object-contain mix-blend-multiply"
                          />
                        ) : (
                          <span
                            aria-hidden
                            className="absolute inset-x-3 bottom-2 top-4 rounded-xl"
                            style={{ backgroundColor: 'rgba(22,19,15,0.06)' }}
                          />
                        )}
                        {/* soft contact shadow so the piece sits on the paper */}
                        <span
                          aria-hidden
                          className="absolute inset-x-4 bottom-0 h-2 rounded-full blur-[6px]"
                          style={{ backgroundColor: 'rgba(22,19,15,0.14)' }}
                        />
                      </div>
                      <span
                        className="mx-auto mt-1.5 block w-max -rotate-2 rounded-[3px] px-2 py-0.5 text-[10px] font-semibold tabular-nums shadow-sm transition-transform duration-300 group-hover:rotate-0"
                        style={{ backgroundColor: TAG_BG, color: INK }}
                      >
                        {formatPrice(product.price)}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Which piece is in focus, and how to use the rail */}
          <div className="px-5 sm:px-8 pb-5 text-center" aria-live="polite">
            {shown ? (
              <p className="text-sm" style={{ color: INK }}>
                <span className="font-semibold">{shown.name}</span>
                <span style={{ color: MUTED }}> · {formatPrice(shown.price)}</span>
              </p>
            ) : (
              <p className="text-xs" style={{ color: MUTED }}>
                Hover a piece to bring it forward · tap to unfold
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Unfolded product card ── */}
      {unfolded && (
        <div
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm sm:p-6"
          onClick={() => setUnfolded(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={unfolded.name}
            onClick={e => e.stopPropagation()}
            className="relative w-full sm:max-w-4xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl"
            style={{ backgroundColor: '#FBF9F5', color: INK }}
          >
            <div className="grid sm:grid-cols-2">
              {/* Garment — on top on phones, on the right on desktop */}
              <div
                className="relative order-1 sm:order-2 min-h-[240px] sm:min-h-[440px]"
                style={{ backgroundColor: STAGE }}
              >
                {unfolded.images?.[0] && (
                  <Image
                    src={unfolded.images[0]}
                    alt={unfolded.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-contain mix-blend-multiply p-6 sm:p-10"
                  />
                )}
                <Hanger className="absolute left-1/2 top-3 h-8 w-24 -translate-x-1/2" />
              </div>

              {/* The card */}
              <div className="order-2 sm:order-1 p-6 sm:p-8">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: MUTED }}>
                    {unfolded.category || 'Featured piece'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setUnfolded(null)}
                    aria-label="Close"
                    className="shrink-0 rounded-full p-1.5 hover:bg-black/5 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>

                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-semibold leading-tight">
                  {unfolded.name}
                </h3>

                <div className="mt-3 flex items-baseline gap-3">
                  <span className="text-xl font-bold tabular-nums">{formatPrice(unfolded.price)}</span>
                  {unfolded.compare_price && unfolded.compare_price > unfolded.price && (
                    <span className="text-sm line-through tabular-nums" style={{ color: MUTED }}>
                      {formatPrice(unfolded.compare_price)}
                    </span>
                  )}
                  {unfolded.stock_status === 'out_of_stock' && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                      Sold out
                    </span>
                  )}
                </div>

                {unfolded.review_count > 0 && (
                  <div className="mt-2 flex items-center gap-1 text-xs font-medium" style={{ color: MUTED }}>
                    <Star size={12} className="text-amber-500 fill-amber-500" />
                    {unfolded.rating.toFixed(1)}
                    <span>({unfolded.review_count})</span>
                  </div>
                )}

                {unfolded.description && (
                  <p className="mt-4 text-sm leading-relaxed" style={{ color: '#4C4438' }}>
                    {unfolded.description}
                  </p>
                )}

                {unfolded.bullet_points?.length > 0 && (
                  <ul className="mt-3 space-y-1.5 text-sm" style={{ color: '#4C4438' }}>
                    {unfolded.bullet_points.slice(0, 4).map((point, i) => (
                      <li key={i} className="flex gap-2">
                        <span aria-hidden style={{ color: MUTED }}>—</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={soldOut}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16130F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2A241F] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ShoppingBag size={16} />
                  {soldOut ? 'Sold out' : 'Add to bag'}
                </button>

                <Link
                  href={`/products/${unfolded.slug}`}
                  className="mt-3 block text-center text-xs font-medium underline underline-offset-4"
                  style={{ color: MUTED }}
                >
                  View full details
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
