# Theme Library

Merchants pick a storefront look in **Admin → Themes**. A theme is more than a
color: it changes the **layout** (navbar, hero, product cards, category tiles,
footer, section order) *and* the **tokens** (colors in light + dark, fonts,
corner radius, shadows, borders) together.

| Theme   | Tier    | Best for              | Nav      | Hero      | Cards    |
|---------|---------|-----------------------|----------|-----------|----------|
| Classic | free    | anything (the original look) | floating | immersive | soft |
| Bloom   | free    | beauty, gifts         | floating | split     | soft     |
| Harvest | free    | grocery, food         | bar      | band      | market   |
| Mono    | free    | minimal brands        | centered | minimal   | flat     |
| Pop     | free    | kids, gifts, youth    | bar      | split     | pop      |
| Atelier | **pro** | clothing, home décor  | centered | editorial | portrait |
| Volt    | **pro** | gadgets, computers    | bar      | band      | spec     |
| Noir    | **pro** | jewellery, watches    | centered | immersive | portrait |
| Cobalt  | free    | electronics, office, anything | bar | split | spec |
| Ember   | free    | café, bakery, menus   | bar      | editorial | market   |
| Tide    | free    | wellness, skincare    | floating | split     | flat     |
| Saffron | free    | festive, gifting      | bar      | immersive | market   |
| Terra   | **pro** | home & furniture      | floating | band      | portrait |
| Orchid  | **pro** | fashion, beauty       | centered | editorial | soft     |
| Pearl   | **pro** | bridal, jewellery     | centered | minimal   | portrait |
| Blaze   | **pro** | sneakers, streetwear  | floating | immersive | spec     |

## How it works

```
site_settings.theme_style  ──►  lib/storeTheme.ts  (once per request, from the hostname)
                                   │
                ┌──────────────────┴───────────────────┐
                ▼                                      ▼
   lib/themes/css.ts                         StoreThemeProvider (client context)
   buildThemeCss() → a <style> block          Navbar / ProductCard / Footer … read
   scoped to [data-store-theme="key"]         theme.layout.* to pick their variant
   (colors, radius, shadows, fonts)
```

* **Scoping.** All theme CSS is scoped to `[data-store-theme="…"]`, which exists
  only on the storefront wrapper in `app/(store)/layout.tsx`. The admin panel,
  login pages and platform site never receive theme variables.
* **Classic is the identity theme.** It emits no CSS, so every existing store
  looks exactly as it did before until its owner chooses something else.
* **Tailwind tokens.** `rounded-lg/xl/2xl/3xl`, `shadow-card` and `shadow-hover`
  read CSS variables with the old values as fallbacks (`tailwind.config.js`).
* **Accent color.** `site_settings.theme_preset = 'theme'` means "use the theme's
  palette". Any other value (`indigo`, `softGreen`, `custom`) is the merchant's
  own color and wins over the theme's accent. A merchant's custom font also wins.
* **Plan gating.** Premium themes need the `premium_themes` plan feature
  (default: Pro). It is enforced in `PUT /api/admin/themes`, not just in the UI.
  Platform admins can change it in the usual plan/feature screen.
* **Preview.** The admin preview is the real storefront in a same-origin
  `<iframe src="/?__theme=key">`. `middleware.ts` honours `__theme` **only** for
  documents loaded in an iframe of our own origin (`Sec-Fetch-Dest: iframe` +
  `Sec-Fetch-Site: same-origin`) and relaxes `X-Frame-Options` / `frame-ancestors`
  only in that case. Normal visitors can never be shown an unsaved theme.

## Adding a theme

1. Add a key to `ThemeKey` in `lib/themes/types.ts`.
2. Add one `ThemeDef` object in `lib/themes/registry.ts` and append it to `THEME_LIST`.
   Pick `layout` variants from the existing ones, and a `fonts` pair.
3. New font? Add it to the `GOOGLE_FONTS_HREF` stylesheet URL in
   `lib/themes/fonts.ts`, to `THEME_FONT_VAR` in `lib/themes/css.ts`, and to the
   `ThemeFontKey` union. Also declare its family in `app/globals.css` (the
   `--tf-*` block).
4. Add the key to the `check` constraint in `supabase-migration-themes.sql`
   and in the newest migration (currently `supabase-migration-themes-v2.sql`),
   then run that migration in Supabase.
5. Run `npm run themes:check` — it verifies hex values, WCAG contrast
   (text 7:1 / secondary 4.5:1 / text-on-accent 4.5:1 …), scoping, safety and
   that a merchant's own color/font still win.

New **layout variants** (a new hero, card, …) go in the component itself
(`components/store/HeroSection.tsx`, `ProductCard.tsx`, …) plus the union type.

## Rolling out

1. Run `supabase-migration-themes.sql` once (adds `site_settings.theme_style`,
   default `'classic'`). Until it is run, the storefront keeps working as Classic
   and the Themes page shows a banner explaining what to do.
2. Deploy.
