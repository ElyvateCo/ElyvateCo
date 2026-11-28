import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getOwnedStore } from '@/lib/ownedStore'
import { featureAllowed, lockedResponse } from '@/lib/plans'
import { getTheme, isThemeKey, DEFAULT_THEME_KEY } from '@/lib/themes/registry'

export const dynamic = 'force-dynamic'

// The real-color presets a merchant can "keep" when they switch themes.
const OWN_COLORS = ['indigo', 'softGreen', 'custom']

// GET — what this store uses now, and whether premium themes are unlocked.
// (The theme definitions themselves live in lib/themes and ship with the page.)
export async function GET() {
  const store = await getOwnedStore()
  if (!store) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data } = await supabaseAdmin().from('site_settings').select('*').eq('store_id', store.id).maybeSingle()
  const row = (data ?? {}) as Record<string, unknown>
  const preset = typeof row.theme_preset === 'string' ? row.theme_preset : 'indigo'
  const access = await featureAllowed(store, 'premium_themes')

  return NextResponse.json({
    current: getTheme(row.theme_style).key,
    // 'theme' = the theme's own palette, anything else = the merchant's own color
    accent: preset === 'theme' ? 'theme' : 'keep',
    ownColorAvailable: OWN_COLORS.includes(preset),
    ownColorHex: typeof row.custom_theme_hex === 'string' ? row.custom_theme_hex : null,
    ownColorPreset: preset,
    premiumUnlocked: access.allowed,
    premiumMinPlan: access.minPlan,
    migrated: 'theme_style' in row || data === null,
  })
}

// PUT — switch theme. Body: { themeStyle: 'atelier', accent: 'theme' | 'keep' }
export async function PUT(req: NextRequest) {
  const store = await getOwnedStore()
  if (!store) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  if (!isThemeKey(body.themeStyle)) {
    return NextResponse.json({ error: 'Unknown theme' }, { status: 400 })
  }
  const theme = getTheme(body.themeStyle)

  // Premium themes need the plan. Checked here, on the server — the buttons in
  // the admin only reflect it, they don't enforce it.
  if (theme.tier === 'premium') {
    const access = await featureAllowed(store, 'premium_themes')
    if (!access.allowed) return lockedResponse(access.label, access.minPlan, true)
  }

  const db = supabaseAdmin()
  const { data: existing } = await db.from('site_settings').select('*').eq('store_id', store.id).maybeSingle()
  const currentPreset = typeof existing?.theme_preset === 'string' ? existing.theme_preset : 'indigo'

  const update: Record<string, unknown> = { theme_style: theme.key }
  // "Use the theme's colors" — or keep the merchant's own color, if they have one.
  if (body.accent === 'keep' && OWN_COLORS.includes(currentPreset)) {
    // leave theme_preset / custom_theme_hex exactly as they are
  } else {
    // Classic's own palette IS the original indigo; every other theme brings its own.
    update.theme_preset = theme.key === DEFAULT_THEME_KEY ? 'indigo' : 'theme'
  }

  const result = existing?.id
    ? await db.from('site_settings').update(update).eq('id', existing.id).select().single()
    : await db.from('site_settings').insert({ ...update, store_id: store.id, store_name: store.store_name }).select().single()

  if (result.error) {
    const missing = /theme_style/.test(result.error.message)
    return NextResponse.json(
      { error: missing ? 'The themes update has not been installed yet. Run supabase-migration-themes.sql in Supabase, then try again.' : result.error.message },
      { status: missing ? 409 : 500 },
    )
  }
  return NextResponse.json({ ok: true, current: theme.key, accent: (result.data as Record<string, unknown>).theme_preset === 'theme' ? 'theme' : 'keep' })
}
