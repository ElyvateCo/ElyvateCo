import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getOwnedStore } from '@/lib/ownedStore'
import { checkLink } from '@/lib/mediaLinks'
import { stripProtected } from '@/lib/stripProtected'
import { requireFeature } from '@/lib/plans'
import { normalizeBDPhone } from '@/lib/phone'
import { isThemePresetKey } from '@/lib/themePresets'

export async function PUT(req: NextRequest) {
  const store = await getOwnedStore()
  if (!store) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  // A merchant can never re-assign this row to another store or change its id
  delete body.store_id
  stripProtected(body)

  // The theme is switched only through /api/admin/themes (it checks the plan).
  // Dropping it here also stops a settings page that was open in another tab
  // from silently putting an old theme back when it saves.
  delete body.theme_style
  // theme_preset: a built-in color, 'custom', or 'theme' (= the theme's own colors)
  if ('theme_preset' in body && !(body.theme_preset === 'theme' || body.theme_preset === 'custom' || isThemePresetKey(body.theme_preset))) {
    delete body.theme_preset
  }

  // Logo and custom font are pasted LINKS. The font link is written into a
  // <style> tag on the storefront, so it gets the strict "CSS-safe" check.
  if ('logo_url' in body) {
    const r = checkLink(body.logo_url, 'Logo link')
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 })
    body.logo_url = r.value
  }
  // The animated logo loop from the logo studio (an uploaded https URL, or an
  // internal /api/media/... proxy path in dev).
  if ('logo_video_url' in body) {
    const v = body.logo_video_url
    if (typeof v === 'string' && v.trim().startsWith('/api/media/')) {
      body.logo_video_url = v.trim()
    } else {
      const r = checkLink(v, 'Logo video link')
      if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 })
      body.logo_video_url = r.value
    }
  }
  if ('custom_font_url' in body) {
    const r = checkLink(body.custom_font_url, 'Font link', { cssSafe: true })
    if (!r.ok) return NextResponse.json({ error: r.error + ' (no spaces, quotes or brackets)' }, { status: 400 })
    body.custom_font_url = r.value
    if (!r.value) body.custom_font_name = null
  }

  // bKash / Nagad receiving numbers: must be real Bangladeshi mobile numbers,
  // and a wallet can't be switched on without one.
  for (const [on, num, type, label] of [
    ['bkash_enabled', 'bkash_number', 'bkash_type', 'bKash'],
    ['nagad_enabled', 'nagad_number', 'nagad_type', 'Nagad'],
  ] as const) {
    if (num in body) {
      const raw = typeof body[num] === 'string' ? body[num].trim() : ''
      const clean = raw ? normalizeBDPhone(raw) : null
      if (raw && !clean) {
        return NextResponse.json({ error: `${label} number must be a valid Bangladeshi mobile number, like 01712345678` }, { status: 400 })
      }
      body[num] = clean
    }
    if (type in body && !['personal', 'agent', 'merchant'].includes(body[type])) body[type] = 'personal'
    if (body[on] === true && !body[num]) {
      return NextResponse.json({ error: `Add your ${label} number before turning ${label} on` }, { status: 400 })
    }
  }
  const db = supabaseAdmin()

  const { data: existing } = await db.from('site_settings').select('id, custom_font_url').eq('store_id', store.id).maybeSingle()

  // Plan check: a locked feature can't be newly set (leaving a saved value alone is fine)
  if (typeof body.custom_font_url === 'string' && body.custom_font_url.trim() && body.custom_font_url !== existing?.custom_font_url) {
    const locked = await requireFeature(store, 'custom_font')
    if (locked) return locked
  }

  // If the database lacks an optional column (a migration wasn't run), drop just
  // that field and save the rest — instead of failing the whole save.
  const skipped: string[] = []
  let result = existing?.id
    ? await db.from('site_settings').update(body).eq('id', existing.id).select().single()
    : await db.from('site_settings').insert({ ...body, store_id: store.id }).select().single()
  for (let i = 0; i < 8 && result.error; i++) {
    const m = /Could not find the '([a-z_]+)' column/.exec(result.error.message)
    if (!m || !(m[1] in body)) break
    delete body[m[1]]; skipped.push(m[1])
    result = existing?.id
      ? await db.from('site_settings').update(body).eq('id', existing.id).select().single()
      : await db.from('site_settings').insert({ ...body, store_id: store.id }).select().single()
  }

  if (result.error) return NextResponse.json({ error: result.error.message }, { status: 500 })
  return NextResponse.json({ data: result.data, skipped })
}

// GET — this store's own settings row (used by the admin settings page)
export async function GET(req: NextRequest) {
  const store = await getOwnedStore()
  if (!store) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = supabaseAdmin()
  const { data } = await db.from('site_settings').select('*').eq('store_id', store.id).maybeSingle()
  return NextResponse.json(data)
}
