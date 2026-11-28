import { formatPrice } from '@/lib/money'
import Image from 'next/image'
import Link from 'next/link'
import { Star } from 'lucide-react'
import { Product } from '@/lib/supabase'
import type { CardVariant } from '@/lib/themes/types'
import WishlistButton from './WishlistButton'

// The small card in the horizontal "Popular" carousel. Follows the theme's
// card style: square-cornered and tall for editorial themes, outlined for
// the bordered ones, hard-shadowed for Pop.
const FRAME: Record<CardVariant, string> = {
  soft:     'aspect-square rounded-3xl',
  portrait: 'aspect-[4/5]',
  spec:     'aspect-square rounded-3xl border border-surface-200',
  market:   'aspect-square rounded-3xl border border-surface-200',
  flat:     'aspect-[3/4]',
  pop:      'aspect-square rounded-3xl border-2 border-surface-300 shadow-card',
}

export default function ProductCardCompact({ product, variant = 'soft' }: { product: Product; variant?: CardVariant }) {
  const img = product.images?.[0] ?? '/placeholder.png'

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block w-[44vw] sm:w-[200px] shrink-0 snap-start"
    >
      <div className={`relative overflow-hidden bg-surface-100 mb-3 ${FRAME[variant]}`}>
        <Image
          src={img}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 44vw, 200px"
          className="object-cover zoom-img"
        />
        {product.compare_price && (
          <span className="absolute top-3 left-3 bg-brand-600 text-white text-xs font-semibold px-2.5 py-1 rounded-xl">
            SALE
          </span>
        )}
        <WishlistButton product={product} size={14} className="absolute top-3 right-3 w-7 h-7 shadow-card" />
      </div>

      <h3 className="text-sm font-semibold text-ink-primary leading-snug mb-1 break-words [display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical] overflow-hidden">
        {product.name}
      </h3>

      <div className="flex items-center justify-between">
        <span className={`text-sm font-bold text-ink-primary ${variant === 'soft' ? '' : 'tabular-nums'}`}>{formatPrice(product.price)}</span>
        {product.review_count > 0 && (
          <span className="flex items-center gap-1 text-xs text-ink-muted">
            <Star size={11} className="text-amber-400 fill-amber-400" />
            {product.rating.toFixed(1)}
          </span>
        )}
      </div>
    </Link>
  )
}
