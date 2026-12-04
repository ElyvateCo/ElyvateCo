import Navbar from '@/components/store/Navbar'
import Footer from '@/components/store/Footer'
import BottomNav from '@/components/store/BottomNav'
import AnnouncementBar from '@/components/store/AnnouncementBar'
import { requireCurrentStore } from '@/lib/currentStore'
import { StoreProvider } from '@/lib/storeContext'
import { StoreThemeProvider } from '@/lib/storeThemeContext'
import { getStoreAppearance } from '@/lib/storeTheme'
import { buildThemeCss } from '@/lib/themes/css'
import { THEME_FONT_CLASSES } from '@/lib/themes/fonts'

// Same revalidation window as the rest of the storefront pages.
export const dynamic = 'force-dynamic'

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  // 404s automatically if this hostname doesn't belong to any store
  const store = await requireCurrentStore()
  const { theme, accentFromTheme, customFontUrl, announcement, brand } = await getStoreAppearance()

  // The theme's colors, fonts, corner radius and shadows. Scoped to the wrapper
  // below, so they only ever affect the storefront. (Classic produces no CSS.)
  const themeCss = buildThemeCss(theme, { accentFromTheme, customFont: !!customFontUrl })

  return (
    <StoreProvider storeId={store.id}>
      <StoreThemeProvider themeKey={theme.key} brand={brand}>
        {themeCss && <style dangerouslySetInnerHTML={{ __html: themeCss }} />}
        <div
          data-store-theme={theme.key}
          className={`${THEME_FONT_CLASSES} min-h-screen flex flex-col bg-surface-0 text-ink-primary transition-colors duration-300`}
        >
          <AnnouncementBar text={announcement} />
          <Navbar />
          {/* Clears the fixed announcement bar (its height is published as a CSS var) */}
          <main className="flex-1 pb-20 md:pb-0" style={{ paddingTop: 'var(--announce-h, 0px)' }}>{children}</main>
          <div className="hidden md:block">
            <Footer />
          </div>
          <BottomNav />
        </div>
      </StoreThemeProvider>
    </StoreProvider>
  )
}
