'use client'
import { Product } from '@/lib/supabase'
import { useStoreTheme } from '@/lib/storeThemeContext'
import ProductCard from './ProductCard'

export default function ProductGrid({ products }: { products: Product[] }) {
  const { theme } = useStoreTheme()
  // Cards without a box around them need more air between rows.
  const airy = theme.layout.card === 'portrait' || theme.layout.card === 'flat'

  if (products.length === 0) {
    return (
      <div className="text-center py-20 text-ink-muted">
        <p className="text-lg">No products yet. Check back soon!</p>
      </div>
    )
  }

  return (
    <div className={`grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${airy ? 'gap-x-4 gap-y-9 sm:gap-x-6' : 'gap-4 sm:gap-6'}`}>
      {products.map(product => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
