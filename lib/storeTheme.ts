import { headers } from 'next/headers'
import { cache } from 'react'
import { supabase } from '@/lib/supabase'
import { getCurrentStore, type CurrentStore } from '@/lib/currentStore'
import { parseCssSafeUrl } from '@/lib/mediaLinks'
import { getTheme, isThemeKey } from '@/lib/themes/registry'
import type { ThemeDef } from '@/lib/themes/types'

// Everything the storefront needs to know about "how should this store look",
// resolved once per request (React cache) from the hostname — never from
// anything the visitor can send in a request body.

export type StoreBrand = {
  name: string
  logoUrl: string | null
  /** Animated logo loop (MP4/WebM) from the logo studio */
  logoVideoUrl: string | null
  tagline: string | null
  instagramUrl: string | null
  tiktokUrl: string | null
  facebookUrl: string | null
}

export type StoreAppearance = {
  store: CurrentStore | null
  theme: ThemeDef
  /** 'indigo' | 'softGreen' | 'custom' | 'theme' (use the theme's own palette) */
  themePreset: string
  customThemeHex: string | null
  customFontUrl: string | null
  /** true = brand-* colors come from the theme; false = from the merchant's own color */
  accentFromTheme: boolean
  announcement: string | null
  /** false = the merchant turned the "New Arrivals" section off */
  showNewArrivals: boolean
  brand: StoreBrand
  /** true while the admin's live preview is showing a theme that isn't saved yet */
  isPreview: boolean
}

function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null
}

export const getStoreAppearance = cache(async (): Promise<StoreAppearance> => {
  const store = await getCurrentStore()

  // `select('*')` on purpose: if the themes migration hasn't been run yet there is
  // simply no `theme_style` column, and the store keeps working as Classic.
  const [settingsRes, heroRes] = store
    ? await Promise.all([
        supabase.from('site_settings').select('*').eq('store_id', store.id).maybeSingle(),
        supabase.from('hero_section').select('subheadline').eq('store_id', store.id).maybeSingle(),
      ])
    : [{ data: null }, { data: null }]
  const s = (settingsRes.data ?? {}) as Record<string, unknown>

  let theme = getTheme(s.theme_style)
  let themePreset = str(s.theme_preset) ?? 'indigo'
  let isPreview = false

  // Admin → Themes → Preview loads the storefront in a same-origin iframe.
  // middleware.ts only sets these headers for exactly that case.
  const h = headers()
  const previewKey = h.get('x-theme-preview')
  if (isThemeKey(previewKey)) {
    theme = getTheme(previewKey)
    isPreview = true
    if (h.get('x-theme-accent') !== 'keep') themePreset = 'theme'
  }

  return {
    store,
    theme,
    themePreset,
    customThemeHex: str(s.custom_theme_hex),
    customFontUrl: parseCssSafeUrl(s.custom_font_url),
    accentFromTheme: themePreset === 'theme',
    announcement: s.announcement_active ? str(s.announcement_text) : null,
    // Missing column (migration not run) = on, as before.
    showNewArrivals: s.show_new_arrivals !== false,
    brand: {
      name: str(s.store_name) ?? store?.store_name ?? 'Store',
      logoUrl: str(s.logo_url),
      logoVideoUrl: str(s.logo_video_url),
      tagline: str((heroRes.data as { subheadline?: unknown } | null)?.subheadline),
      instagramUrl: str(s.instagram_url),
      tiktokUrl: str(s.tiktok_url),
      facebookUrl: str(s.facebook_url),
    },
    isPreview,
  }
})
