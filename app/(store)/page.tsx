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
  const [hero, products, categories, { theme, brand, showNewArrivals }] = await Promise.all([
    getHero(store.id), getProducts(store.id), getCategories(store.id), getStoreAppearance(),
  ])

  return (
    <HomeView
      hero={hero}
      products={products}
      categories={categories}
      theme={theme}
      storeName={brand.name}
      showNewArrivals={showNewArrivals}
    />
  )
}
