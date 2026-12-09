import { supabaseAdmin } from '@/lib/supabase'
import { PLATFORM_URL } from '@/lib/platformHost'
import { ROOT_DOMAIN } from '@/lib/rootDomain'
import { sendMessage } from '@/lib/telegram'

// ============================================================================
// Uptime checks for the main admin panel (/rafiixr → Uptime).
//
// Targets: the platform home page, the health endpoint, and up to 10 of the
// newest live store addresses. Each run writes one row per target to
// `uptime_checks`. When a target changes between up and down, a Telegram
// message goes to your phone (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID).
//
// The check itself is a plain GET with an 8 second limit. A reply under 500
// counts as "up"; a 4xx/5xx reply or no reply counts as "down".
// ============================================================================

export type UptimeResult = {
  target: string
  label: string
  url: string
  ok: boolean
  status: number | null
  ms: number
  error: string | null
}

const MAX_STORES = 10
const TIMEOUT_MS = 8000

export function telegramConfigured(): boolean {
  return !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID
}

// Same key /api/health uses, so the health check can call itself.
function healthKey(): string {
  return (process.env.HEALTH_KEY || '').trim()
}

async function targets(): Promise<{ target: string; label: string; url: string }[]> {
  const list: { target: string; label: string; url: string }[] = [
    { target: 'platform', label: 'Platform home', url: `${PLATFORM_URL}/` },
  ]

  const key = healthKey()
  if (key) {
    list.push({ target: 'health', label: 'Health check', url: `${PLATFORM_URL}/api/health?key=${encodeURIComponent(key)}` })
  }

  if (ROOT_DOMAIN) {
    const { data } = await supabaseAdmin()
      .from('stores')
      .select('subdomain, store_name, status')
      .not('subdomain', 'is', null)
      .neq('status', 'suspended')
      .order('created_at', { ascending: false })
      .limit(MAX_STORES)
    for (const s of (data ?? []) as { subdomain: string | null; store_name: string | null }[]) {
      if (!s.subdomain) continue
      list.push({
        target: `store:${s.subdomain}`,
        label: s.store_name || s.subdomain,
        url: `https://${s.subdomain}.${ROOT_DOMAIN}/`,
      })
    }
  }

  return list
}

async function checkOne(t: { target: string; label: string; url: string }): Promise<UptimeResult> {
  const started = Date.now()
  try {
    const res = await fetch(t.url, {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
      headers: { 'user-agent': 'ElyvateUptime/1.0' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return {
      ...t,
      ok: res.status < 500,
      status: res.status,
      ms: Date.now() - started,
      error: res.status < 500 ? null : `HTTP ${res.status}`,
    }
  } catch (err) {
    return {
      ...t,
      ok: false,
      status: null,
      ms: Date.now() - started,
      error: err instanceof Error ? (err.name === 'TimeoutError' ? `No reply in ${TIMEOUT_MS / 1000}s` : 'Could not connect') : 'Could not connect',
    }
  }
}

// Last known state per target, kept in platform_settings so an alert is sent
// once when a site goes down and once when it comes back — not on every run.
async function loadState(): Promise<Record<string, boolean>> {
  const { data } = await supabaseAdmin().from('platform_settings').select('value').eq('key', 'uptime_state').maybeSingle()
  const value = (data?.value ?? {}) as Record<string, boolean>
  return typeof value === 'object' && value ? value : {}
}

async function saveState(state: Record<string, boolean>): Promise<void> {
  await supabaseAdmin()
    .from('platform_settings')
    .upsert({ key: 'uptime_state', value: state, updated_at: new Date().toISOString() }, { onConflict: 'key' })
}

export async function runUptimeChecks(): Promise<{
  results: UptimeResult[]
  alerts: string[]
  telegram: boolean
  error?: string
}> {
  const db = supabaseAdmin()
  const list = await targets()
  const results = await Promise.all(list.map(checkOne))

  const { error } = await db.from('uptime_checks').insert(
    results.map(r => ({
      target: r.target,
      label: r.label,
      url: r.url,
      ok: r.ok,
      status: r.status,
      ms: r.ms,
      error: r.error,
    })),
  )
  if (error) {
    return {
      results,
      alerts: [],
      telegram: telegramConfigured(),
      error: /uptime_checks/.test(error.message) ? 'Run supabase-migration-monitoring.sql first' : error.message,
    }
  }

  const previous = await loadState()
  const next: Record<string, boolean> = { ...previous }
  const alerts: string[] = []

  for (const r of results) {
    next[r.target] = r.ok
    const before = previous[r.target]
    if (before === true && !r.ok) alerts.push(`DOWN: ${r.label}\n${r.url}\n${r.error || `HTTP ${r.status}`}`)
    if (before === false && r.ok) alerts.push(`BACK UP: ${r.label}\n${r.url}`)
  }

  if (alerts.length && telegramConfigured()) {
    try {
      await sendMessage(`Elyvate uptime alert\n\n${alerts.join('\n\n')}`)
    } catch (err) {
      console.error('uptime: telegram alert failed', err)
    }
  }
  await saveState(next).catch(() => {})

  return { results, alerts, telegram: telegramConfigured() }
}
