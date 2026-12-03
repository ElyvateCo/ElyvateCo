import Link from 'next/link'
import type { HeroSection as HeroType, Product, Category } from '@/lib/supabase'
import type { ThemeDef, HomeSection } from '@/lib/themes/types'
import HeroSection from './HeroSection'
import PopularProducts from './PopularProducts'
import FeaturesBar from './FeaturesBar'
import ProductGrid from './ProductGrid'
import CategoryShowcase from './CategoryShowcase'
import WardrobeRail from './WardrobeRail'

// The storefront home page, laid out by the active theme. Pure (no data
// fetching) so the same view can be rendered by the page, by tests and by previews.
export default function HomeView({ hero, products, categories, theme, storeName, showNewArrivals = true }: {
  hero: HeroType | null
  products: Product[]
  categories: Category[]
  theme: ThemeDef
  storeName: string
  /** Set from Admin → Settings; false hides the "New Arrivals" section */
  showNewArrivals?: boolean
}) {
  const featured = products.filter(p => p.is_featured)
  const popular = featured.length > 0 ? featured : products
  const L = theme.layout

  // Which sections appear, and in what order, is part of the theme.
  const sections: Record<HomeSection, React.ReactNode> = {
    rail:       <WardrobeRail key="rail" products={products} />,
    popular:    <PopularProducts key="popular" products={popular} variant={L.card} />,
    features:   <FeaturesBar key="features" />,
    categories: <CategoryShowcase key="categories" categories={categories} tiles={L.tiles} />,
    arrivals: (
      <section key="arrivals" className="section-pad py-10 sm:py-14">
        <div className="container-xl">
          <div className="flex items-end justify-between mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary">
              New Arrivals
            </h2>
            <Link href="/products" className="text-sm font-medium text-ink-primary underline hover:text-brand-600">
              View all
            </Link>
          </div>
          <ProductGrid products={products} />
        </div>
      </section>
    ),
  }

  // Sections the merchant switched off are dropped from the theme's order.
  const homeOrder = showNewArrivals ? L.homeOrder : L.homeOrder.filter(id => id !== 'arrivals')

  // Only the full-screen hero is overlapped by the content sheet below it.
  const overlaps = L.hero === 'immersive'

  return (
    <>
      <HeroSection
        hero={hero}
        variant={L.hero}
        eyebrow={theme.key === 'classic' ? 'New Collection' : null}
        storeName={storeName}
      />

      {/* Content sheet — overlaps the full-screen hero's rounded bottom corners */}
      <div className={overlaps
        ? 'relative -mt-[var(--hero-overlap,2rem)] sm:-mt-[var(--hero-overlap-sm,3rem)] bg-surface-0 rounded-t-[var(--hero-r,2rem)] sm:rounded-t-[var(--hero-r-sm,3rem)] z-10'
        : ''}>
        {homeOrder.map(id => sections[id])}
      </div>
    </>
  )
}
