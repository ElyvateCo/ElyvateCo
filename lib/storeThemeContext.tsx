'use client'
import { createContext, useContext, useMemo } from 'react'
import { getTheme } from '@/lib/themes/registry'
import type { ThemeDef } from '@/lib/themes/types'
import type { StoreBrand } from '@/lib/storeTheme'

// Lets client components (Navbar, ProductCard …) pick their layout variant and
// show the store's own name/logo. Set on the server in app/(store)/layout.tsx.
type Value = { theme: ThemeDef; brand: StoreBrand }

const DEFAULT_BRAND: StoreBrand = {
  name: 'Store', logoUrl: null, logoVideoUrl: null, tagline: null, instagramUrl: null, tiktokUrl: null, facebookUrl: null,
}

const Ctx = createContext<Value>({ theme: getTheme('classic'), brand: DEFAULT_BRAND })

export function StoreThemeProvider({ themeKey, brand, children }: { themeKey: string; brand: StoreBrand; children: React.ReactNode }) {
  const value = useMemo(() => ({ theme: getTheme(themeKey), brand }), [themeKey, brand])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStoreTheme(): Value {
  return useContext(Ctx)
}
