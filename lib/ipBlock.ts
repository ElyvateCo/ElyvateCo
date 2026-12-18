import { supabaseAdmin } from '@/lib/supabase'

// IPs that must never be blocked (platform owner, webhooks, monitors).
// Add more in Vercel: IP_ALLOWLIST=1.2.3.4,5.6.7.8
function allowlist(): Set<string> {
  const set = new Set<string>()
  set.add('127.0.0.1')
  set.add('::1')
  for (const ip of (process.env.IP_ALLOWLIST || '').split(',')) {
    const v = ip.trim()
    if (v) set.add(v)
  }
  return set
}

export function isAllowlisted(ip: string): boolean {
  return allowlist().has(ip)
}

export async function isBlocked(ip: string): Promise<{ blocked: boolean; reason?: string; until?: string }> {
  if (!ip || ip === 'unknown' || isAllowlisted(ip)) return { blocked: false }
  try {
    const db = supabaseAdmin()
    const { data } = await db.from('ip_blocks').select('reason, blocked_until').eq('ip', ip).maybeSingle()
    if (data && new Date(data.blocked_until).getTime() > Date.now()) {
      return { blocked: true, reason: data.reason, until: data.blocked_until }
    }
    if (data) await db.from('ip_blocks').delete().eq('ip', ip)
  } catch { /* fail open */ }
  return { blocked: false }
}

// Block (or extend) an IP. Escalates: 15 min, then 1 hour, then 24 hours.
export async function blockIp(ip: string, reason: string, minutes = 15): Promise<void> {
  if (!ip || ip === 'unknown' || isAllowlisted(ip)) return
  try {
    const db = supabaseAdmin()
    const { data: existing } = await db.from('ip_blocks').select('hits').eq('ip', ip).maybeSingle()
    const hits = (existing?.hits ?? 0) + 1
    let mins = minutes
    if (hits >= 3) mins = 24 * 60
    else if (hits === 2) mins = 60
    const until = new Date(Date.now() + mins * 60_000).toISOString()
    await db.from('ip_blocks').upsert(
      { ip, reason, blocked_at: new Date().toISOString(), blocked_until: until, hits },
      { onConflict: 'ip' },
    )
  } catch { /* ignore */ }
}

export async function unblockIp(ip: string): Promise<void> {
  try { await supabaseAdmin().from('ip_blocks').delete().eq('ip', ip) } catch { /* ignore */ }
}

export async function listBlocked(): Promise<{ ip: string; reason: string; blocked_at: string; blocked_until: string; hits: number }[]> {
  try {
    const { data } = await supabaseAdmin().from('ip_blocks').select('*').order('blocked_at', { ascending: false }).limit(500)
    const now = Date.now()
    return (data ?? []).filter(r => new Date(r.blocked_until).getTime() > now)
  } catch { return [] }
}
