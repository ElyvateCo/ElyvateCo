import { supabase } from '@/lib/supabase'
import { requireCurrentStore } from '@/lib/currentStore'
import { getStoreAppearance } from '@/lib/storeTheme'
import HomeView from '@/components/store/HomeView'

export const dynamic = 'force-dynamic'

async function getHero(storeId: string) {
  const { data } = await supabase.from('hero_section').select('*').eq('store_id', storeId).maybeSingle()
  return data
}

async function getProducts(storeId: string) {
  const { data } = await supabase
    .from('products')
    .select('*')
    .eq('store_id', storeId)
    .eq('stock_status', 'in_stock')
    .order('created_at', { ascending: false })
  return data || []
}

async function getCategories(storeId: string) {
  const { data } = await supabase
    .from('categories')
    .select('*')
    .eq('store_id', storeId)
    .order('display_order', { ascending: true })
  return data || []
}

export default async function HomePage() {
  const store = await requireCurrentStore()
  const [hero, products, categories, { theme, brand, showNewArrivals, proLocked }] = await Promise.all([
    getHero(store.id), getProducts(store.id), getCategories(store.id), getStoreAppearance(),
  ])

  // Background video is a Pro item: while the store is locked it falls back to
  // the hero image. The saved video links stay in the database.
  const heroView = proLocked && hero ? { ...hero, bg_video: null, bg_video_mobile: null } : hero

  return (
    <HomeView
      hero={heroView}
      products={products}
      categories={categories}
      theme={theme}
      storeName={brand.name}
      showNewArrivals={showNewArrivals}
    />
  )
}
