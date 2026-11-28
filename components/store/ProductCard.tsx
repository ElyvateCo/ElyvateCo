'use client'
import { formatPrice } from '@/lib/money'
import Image from 'next/image'
import Link from 'next/link'
import { Star, ShoppingCart } from 'lucide-react'
import { Product } from '@/lib/supabase'
import { useCart } from '@/lib/cartStore'
import { useStoreTheme } from '@/lib/storeThemeContext'
import WishlistButton from './WishlistButton'
import toast from 'react-hot-toast'

const CLAMP2 = 'break-words [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden'

// Percent off, when the product has a compare-at price (e.g. "-20%").
function percentOff(p: Product): number | null {
  if (!p.compare_price || p.compare_price <= p.price) return null
  return Math.round((1 - p.price / p.compare_price) * 100)
}

// One product card, six looks. The look comes from the active theme
// (lib/themes). All of them share the same behaviour: tap the card to open
// the product, tap the cart button to add it, heart to save it.
export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart()
  const { theme } = useStoreTheme()
  const variant = theme.layout.card
  const img = product.images?.[0] ?? '/placeholder.png'
  const off = percentOff(product)

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault()
    addItem(product)
    toast.success(`${product.name} added to cart!`)
  }

  const photo = (
    <Image
      src={img}
      alt={product.name}
      fill
      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
      className="object-cover zoom-img"
    />
  )

  // Aligned digits for the new card styles; the original (soft) card keeps its exact look.
  const tab = variant === 'soft' ? '' : 'tabular-nums'
  const price = (cls = 'text-base font-bold text-ink-primary') => (
    <span className="flex items-baseline gap-2 min-w-0">
      <span className={`${cls} ${tab}`}>{formatPrice(product.price)}</span>
      {product.compare_price && (
        <span className={`text-xs text-ink-muted line-through ${tab}`}>{formatPrice(product.compare_price)}</span>
      )}
    </span>
  )

  const rating = product.review_count > 0 && (
    <span className="flex items-center gap-1 text-xs text-ink-secondary font-medium">
      <Star size={12} className="text-amber-400 fill-amber-400" />
      {product.rating.toFixed(1)}
      <span className="text-ink-muted font-normal">({product.review_count})</span>
    </span>
  )

  // ── portrait: tall photo, no box, quiet text (Atelier, Noir) ──────────────
  if (variant === 'portrait') {
    return (
      <Link href={`/products/${product.slug}`} className="group block">
        <div className="relative aspect-[4/5] bg-surface-100 overflow-hidden">
          {photo}
          {product.compare_price && (
            <span className="absolute top-3 left-3 bg-surface-0 text-ink-primary text-[11px] font-semibold px-2 py-1">
              {off ? `−${off}%` : 'Sale'}
            </span>
          )}
          <WishlistButton product={product} size={15} className="absolute top-3 right-3 w-8 h-8" />
        </div>
        <div className="pt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className={`text-sm text-ink-primary leading-snug font-display font-semibold ${CLAMP2}`}>{product.name}</h3>
            <div className="mt-1">{price('text-sm text-ink-secondary font-medium')}</div>
          </div>
          <button
            onClick={handleAddToCart}
            className="press shrink-0 text-xs font-semibold text-ink-primary underline underline-offset-4 hover:text-brand-600 py-1"
          >
            Add
          </button>
        </div>
      </Link>
    )
  }

  // ── spec: bordered, compact, reads like a spec sheet (Volt) ───────────────
  if (variant === 'spec') {
    return (
      <Link href={`/products/${product.slug}`} className="group block">
        <div className="card overflow-hidden h-full flex flex-col">
          <div className="relative aspect-square bg-surface-100 overflow-hidden">
            {photo}
            {off && (
              <span className="absolute top-2.5 left-2.5 bg-brand-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-lg tabular-nums">−{off}%</span>
            )}
            <WishlistButton product={product} size={14} className="absolute top-2.5 right-2.5 w-7 h-7" />
          </div>
          <div className="p-3.5 border-t border-surface-200 flex-1 flex flex-col">
            <h3 className={`text-sm font-semibold text-ink-primary leading-snug ${CLAMP2}`}>{product.name}</h3>
            {rating && <div className="mt-1.5">{rating}</div>}
            <div className="mt-auto pt-3 flex items-end justify-between gap-2">
              {price('text-base font-bold text-ink-primary')}
              <button
                onClick={handleAddToCart}
                className="press shrink-0 text-xs font-semibold px-3 py-1.5 rounded-xl border border-ink-primary text-ink-primary hover:bg-ink-primary hover:text-surface-0 transition-colors"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  // ── market: price-first, wide "Add to cart" always visible (Harvest) ──────
  if (variant === 'market') {
    return (
      <Link href={`/products/${product.slug}`} className="group block h-full">
        <div className="card overflow-hidden h-full flex flex-col">
          <div className="relative aspect-[4/3] bg-surface-100 overflow-hidden">
            {photo}
            {off && (
              <span className="absolute top-2.5 left-2.5 bg-brand-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-lg tabular-nums">{off}% off</span>
            )}
            <WishlistButton product={product} size={14} className="absolute top-2.5 right-2.5 w-7 h-7" />
          </div>
          <div className="p-3 flex-1 flex flex-col">
            <h3 className={`text-sm font-semibold text-ink-primary leading-snug ${CLAMP2}`}>{product.name}</h3>
            <div className="mt-2">{price('text-lg font-extrabold text-brand-700')}</div>
            <div className="mt-auto pt-3">
              <button
                onClick={handleAddToCart}
                className="press w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold py-2.5 transition-colors"
              >
                <ShoppingCart size={15} /> Add to cart
              </button>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  // ── flat: photo, then name and price on one hairline row (Mono) ───────────
  if (variant === 'flat') {
    return (
      <Link href={`/products/${product.slug}`} className="group block">
        <div className="relative aspect-[3/4] bg-surface-100 overflow-hidden">
          {photo}
          <WishlistButton product={product} size={15} className="absolute top-3 right-3 w-8 h-8" />
        </div>
        <div className="mt-3 pt-3 border-t border-surface-200">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold text-ink-primary truncate">{product.name}</h3>
            <span className="text-sm text-ink-primary tabular-nums shrink-0">{formatPrice(product.price)}</span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-3">
            <span className="text-xs text-ink-muted">
              {product.compare_price ? <span className="line-through tabular-nums">{formatPrice(product.compare_price)}</span> : product.review_count > 0 ? `${product.rating.toFixed(1)} (${product.review_count})` : ' '}
            </span>
            <button onClick={handleAddToCart} className="press text-xs text-ink-secondary underline underline-offset-4 hover:text-ink-primary py-1">
              Add to cart
            </button>
          </div>
        </div>
      </Link>
    )
  }

  // ── pop: outlined, hard shadow, chunky add button (Pop) ───────────────────
  if (variant === 'pop') {
    return (
      <Link href={`/products/${product.slug}`} className="group block h-full">
        <div className="card overflow-hidden h-full flex flex-col">
          <div className="relative aspect-square bg-brand-100 overflow-hidden border-b-2 border-surface-300">
            {photo}
            {product.compare_price && (
              <span className="absolute top-3 left-3 -rotate-6 bg-brand-600 text-white text-xs font-extrabold px-2.5 py-1 rounded-xl border-2 border-surface-300">
                {off ? `−${off}%` : 'SALE!'}
              </span>
            )}
            <WishlistButton product={product} size={15} className="absolute top-3 right-3 w-8 h-8 border-2 border-surface-300" />
          </div>
          <div className="p-3.5 flex-1 flex flex-col">
            <h3 className={`text-sm font-bold text-ink-primary leading-snug ${CLAMP2}`}>{product.name}</h3>
            <div className="mt-auto pt-3 flex items-center justify-between gap-2">
              {price('text-lg font-extrabold text-ink-primary')}
              <button
                onClick={handleAddToCart}
                aria-label="Add to cart"
                className="press w-10 h-10 shrink-0 rounded-xl bg-brand-600 text-white flex items-center justify-center border-2 border-surface-300 shadow-[2px_2px_0_0_rgb(var(--color-surface-300))] active:shadow-none active:translate-x-0.5 active:translate-y-0.5"
              >
                <ShoppingCart size={16} />
              </button>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  // ── soft: the original rounded, shadowed card (Classic, Bloom) ────────────
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="card overflow-hidden">
        {/* Image */}
        <div className="relative aspect-square bg-surface-100 overflow-hidden">
          {photo}
          {product.compare_price && (
            <span className="absolute top-3 left-3 bg-brand-600 text-white text-xs font-semibold px-2.5 py-1 rounded-xl">
              SALE
            </span>
          )}
          <WishlistButton product={product} size={15} className="absolute top-3 right-3 w-8 h-8 shadow-card" />
        </div>

        {/* Info */}
        <div className="p-4">
          {rating && <div className="mb-2">{rating}</div>}

          <h3 className={`text-sm font-semibold text-ink-primary leading-snug mb-1 ${CLAMP2}`}>
            {product.name}
          </h3>

          {/* Price row */}
          <div className="flex items-center justify-between mt-3">
            {price()}
            <button
              onClick={handleAddToCart}
              aria-label="Add to cart"
              className="press w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center hover:bg-brand-700"
            >
              <ShoppingCart size={14} className="text-white" />
            </button>
          </div>
        </div>
      </div>
    </Link>
  )
}
