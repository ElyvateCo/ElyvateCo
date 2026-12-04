import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Fall back to placeholder values when env vars are missing so that `next build`
// (which imports this module while collecting page data) does not throw
// "supabaseUrl is required." Real values come from the deployment env.
const supabaseUrl     = process.env.NEXT_PUBLIC_SUPABASE_URL     || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key'

// Server-side / shared read-only client (no auth session)
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Shopper (customer) browser client. The login is kept PER STORE: being logged
// in on one store never logs you in on another — even when both are opened on
// the same address (e.g. the shared Vercel preview, /?store=name).
const _browserClients = new Map<string, SupabaseClient>()

function shopperStorageKey(): string {
  if (typeof window === 'undefined') return 'elyvate-shopper'
  const preview = document.cookie.split('; ').find(c => c.startsWith('elyvate_preview_store='))?.split('=')[1] || ''
  return `elyvate-shopper:${window.location.host}:${preview}`
}

export function supabaseBrowser(): SupabaseClient {
  const key = shopperStorageKey()
  let client = _browserClients.get(key)
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: key,
      },
    })
    _browserClients.set(key, client)
  }
  return client
}

// Server-side admin client (never expose to frontend)
export const supabaseAdmin = () =>
  createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-role-key', {
    auth: { autoRefreshToken: false, persistSession: false },
  })

// ─── Types ──────────────────────────────────────────────────────────────────

export type Product = {
  store_id?: string
  id: string
  name: string
  slug: string
  description: string
  bullet_points: string[]
  price: number
  compare_price: number | null
  images: string[]
  product_videos: string[]
  promo_video_url: string | null
  promo_video_enabled: boolean
  category: string
  stock_status: 'in_stock' | 'out_of_stock'
  stock_quantity?: number | null   // null / missing = stock is not counted
  is_featured: boolean
  rating: number
  review_count: number
  created_at: string
}

export type Category = {
  store_id?: string
  id: string
  name: string
  slug: string
  image_url: string | null
  display_order: number
  created_at: string
}

export type Order = {
  store_id?: string
  id: string
  customer_name: string
  customer_email: string
  customer_phone: string
  customer_address: string
  customer_city: string
  customer_country: string
  customer_zip: string
  product_id: string
  product_name: string
  quantity: number
  total_price: number
  payment_status: 'pending' | 'paid' | 'failed'
  payment_method: 'card' | 'crypto_usdt' | 'cod' | 'bkash_manual' | 'nagad_manual' | 'bkash_auto' | 'nagad_auto'
  delivery_charge?: number
  delivery_zone?: string | null
  gateway_payment_id?: string | null
  payment_trx_id?: string | null
  payment_sender_number?: string | null
  crypto_amount: number | null
  crypto_network: string | null
  order_status: 'processing' | 'fulfilled' | 'shipped' | 'delivered' | 'cancelled'
  twocheckout_ref: string | null
  coupon_code: string | null
  discount_amount: number
  tracking_number: string | null
  tracking_carrier: string | null
  supplier_order_id: string | null
  fulfilled_at: string | null
  notes: string | null
  created_at: string
}

export type HeroSection = {
  store_id?: string
  id: string
  headline: string
  subheadline: string
  cta_text: string
  cta_link: string
  bg_image: string
  bg_image_mobile: string | null
  bg_video: string | null
  bg_video_mobile: string | null
  headline_morph_words: string | null
}

export type SiteSettings = {
  store_id?: string
  id: string
  store_name: string
  logo_url: string | null
  /** Generated garden loop used as the storefront logo (null = text name) */
  logo_video_url?: string | null
  announcement_text: string | null
  announcement_active: boolean
  /** "New Arrivals" section on the storefront home page */
  show_new_arrivals?: boolean
  instagram_url: string | null
  tiktok_url: string | null
  facebook_url: string | null
  custom_font_url: string | null
  custom_font_name: string | null
  theme_preset: string | null
  /** Storefront theme key from lib/themes (null/undefined = 'classic') */
  theme_style?: string | null
  custom_theme_hex: string | null
  crypto_usdt_enabled: boolean
  crypto_usdt_address: string | null
  crypto_usdt_network: string | null
  cod_enabled?: boolean
  bkash_auto_enabled?: boolean
  nagad_auto_enabled?: boolean
  bkash_enabled?: boolean
  bkash_number?: string | null
  bkash_type?: 'personal' | 'agent' | 'merchant'
  nagad_enabled?: boolean
  nagad_number?: string | null
  nagad_type?: 'personal' | 'agent' | 'merchant'
}

export type ContactMessage = {
  store_id?: string
  id: string
  name: string
  email: string
  order_id: string | null
  message: string
  status: 'new' | 'read' | 'replied'
  created_at: string
}

export type Notification = {
  store_id?: string
  id: string
  type: 'broadcast' | 'order_update'
  title: string
  message: string
  link: string | null
  order_id: string | null
  created_at: string
}

export type ErrorLog = {
  store_id?: string
  id: string
  message: string
  stack: string | null
  url: string | null
  user_agent: string | null
  created_at: string
}
