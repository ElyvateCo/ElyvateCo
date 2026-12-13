import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { supabaseAdmin } from '@/lib/supabase'
import { validateSubdomain } from '@/lib/reservedSubdomains'
import { loadTrialSettings } from '@/lib/platformSettings'

async function createStore(req: NextRequest) {
  // Who's asking, verified from their cookie session — never trust a
  // client-supplied user id here, or anyone could create a store owned
  // by someone else's account.
  const sb = supabaseServer()
  const { data: { user }, error: authError } = await sb.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  }

  const body = await req.json()
  // No angle brackets: store names end up inside email HTML
  const storeName = typeof body.storeName === 'string' ? body.storeName.replace(/[<>]/g, '').slice(0, 80) : ''
  const subdomain = body.subdomain
  if (!storeName?.trim() || typeof subdomain !== 'string' || !subdomain.trim()) {
    return NextResponse.json({ error: 'Store name and subdomain are required' }, { status: 400 })
  }

  const check = validateSubdomain(subdomain)
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 })
  const cleanSubdomain = check.value

  const admin = supabaseAdmin()

  // One store per account for now — Phase 2 keeps this simple
  const { data: existing } = await admin
    .from('stores')
    .select('id')
    .eq('owner_user_id', user.id)
    .maybeSingle()
  if (existing) {
    return NextResponse.json({ error: 'You already have a store on this account' }, { status: 400 })
  }

  const baseRow = { owner_user_id: user.id, store_name: storeName.trim(), subdomain: cleanSubdomain }
  let { data: store, error: storeError } = await admin
    .from('stores')
    .insert({ ...baseRow, admin_path: 'admin' })
    .select()
    .single()

  // The admin_path column comes from a newer migration — if it isn't in the
  // database yet, create the store without it rather than failing.
  if (storeError && /admin_path/.test(storeError.message)) {
    ;({ data: store, error: storeError } = await admin.from('stores').insert(baseRow).select().single())
  }
  // A free trial is only given while the master switch (main admin → Plans & features) is ON
  // and today sits inside the chosen start/end window. The trial then ends at the
  // window's end date (or days from now if no window was set), so every merchant
  // sees the same countdown.
  if (store && !storeError) {
    const trial = await loadTrialSettings()
    const now = Date.now()
    const inWindow = trial.enabled
      && (!trial.start_at || Date.parse(trial.start_at) <= now)
      && (!trial.end_at || Date.parse(trial.end_at) > now)
    if (inWindow) {
      const end = trial.end_at ? Date.parse(trial.end_at) : now + trial.days * 86400_000
      await admin.from('stores').update({ trial_ends_at: new Date(end).toISOString() }).eq('id', store.id)
    }
  }

  if (storeError) {
    const message = storeError.code === '23505'
      ? 'That subdomain is already taken — try another.'
      : storeError.message
    return NextResponse.json({ error: message }, { status: 400 })
  }

  // Every store needs its own hero_section + site_settings row so the
  // storefront and admin panel have something to read from day one.
  await admin.from('hero_section').insert({
    store_id: store.id,
    headline: `Welcome to ${storeName.trim()}`,
  })
  await admin.from('site_settings').insert({
    store_id: store.id,
    store_name: storeName.trim(),
  })

  return NextResponse.json({ store })
}

// A crash here must still answer with readable JSON (the signup page shows
// this message on screen) instead of an empty server-error page.
export async function POST(req: NextRequest) {
  try {
    return await createStore(req)
  } catch (err) {
    console.error('Store create crashed:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Unexpected server error' }, { status: 500 })
  }
}
