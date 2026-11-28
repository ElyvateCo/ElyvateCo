import ThemeLibrary from '@/components/admin/ThemeLibrary'
import { THEME_FONT_CLASSES } from '@/lib/themes/fonts'

// Server wrapper: it carries the font classes so the "Aa" specimens on the
// theme cards render in each theme's real typeface.
export default function ThemesPage() {
  return (
    <div className={THEME_FONT_CLASSES}>
      <ThemeLibrary />
    </div>
  )
}
