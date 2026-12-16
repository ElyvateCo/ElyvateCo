import { supabaseAdmin } from '@/lib/supabase'

// Platform-wide switches, edited in the main admin (/rafiixr).
export type TrialSettings = { enabled: boolean; days: number; start_at: string | null; end_at: string | null }

const DEFAULT_TRIAL: TrialSettings = { enabled: false, days: 14, start_at: null, end_at: null }   // the trial starts OFF
let cache: { at: number; trial: TrialSettings } | null = null

function isoOrNull(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null
  const t = Date.parse(v)
  return Number.isFinite(t) ? new Date(t).toISOString() : null
}

// True only when the master switch is ON and today sits inside the chosen
// window (or no window was chosen, which keeps the old days-only behaviour).
export function trialWindowActive(t: TrialSettings, now = Date.now()): boolean {
  if (!t.enabled) return false
  if (t.start_at && Date.parse(t.start_at) > now) return false
  if (t.end_at && Date.parse(t.end_at) <= now) return false
  return true
}

export async function loadTrialSettings(force = false): Promise<TrialSettings> {
  if (!force && cache && Date.now() - cache.at < 15_000) return cache.trial
  let trial = DEFAULT_TRIAL
  try {
    const { data } = await supabaseAdmin().from('platform_settings').select('value').eq('key', 'free_trial').maybeSingle()
    const v = data?.value as { enabled?: unknown; days?: unknown; start_at?: unknown; end_at?: unknown } | undefined
    if (v) {
      const days = Number(v.days)
      trial = {
        enabled: v.enabled === true,
        days: Number.isInteger(days) && days >= 1 && days <= 365 ? days : 14,
        start_at: isoOrNull(v.start_at),
        end_at: isoOrNull(v.end_at),
      }
    }
  } catch { /* use defaults */ }
  cache = { at: Date.now(), trial }
  return trial
}

export function clearPlatformSettingsCache() {
  cache = null
  lockCache = null
  paymentCache = null
}

// ── Payments switch ────────────────────────────────────────────────────────
// OFF (default) = paid plans are "coming soon": merchants see a friendly
// coming-soon page and no checkout can start. ON = the normal UddoktaPay flow
// runs (and still needs the UddoktaPay keys).
export type PaymentSettings = { enabled: boolean }
let paymentCache: { at: number; pay: PaymentSettings } | null = null

export async function loadPaymentSettings(force = false): Promise<PaymentSettings> {
  if (!force && paymentCache && Date.now() - paymentCache.at < 15_000) return paymentCache.pay
  let pay: PaymentSettings = { enabled: false }
  try {
    const { data } = await supabaseAdmin().from('platform_settings').select('value').eq('key', 'payments_open').maybeSingle()
    const v = data?.value as { enabled?: unknown } | undefined
    if (v) pay = { enabled: v.enabled === true }
  } catch { /* use defaults */ }
  paymentCache = { at: Date.now(), pay }
  return pay
}

// ── Pro lock ───────────────────────────────────────────────────────────────
// When ON, a store with no paid plan and no active trial loses every Pro item
// on its storefront and in its admin (premium theme, background video, custom
// font, online payments, renamed admin address). Saved choices are kept and
// come back as soon as the store pays. OFF keeps the old behaviour.
export type ProLockSettings = { enabled: boolean }
let lockCache: { at: number; lock: ProLockSettings } | null = null

export async function loadProLockSettings(force = false): Promise<ProLockSettings> {
  if (!force && lockCache && Date.now() - lockCache.at < 15_000) return lockCache.lock
  let lock: ProLockSettings = { enabled: false }
  try {
    const { data } = await supabaseAdmin().from('platform_settings').select('value').eq('key', 'pro_lock').maybeSingle()
    const v = data?.value as { enabled?: unknown } | undefined
    if (v) lock = { enabled: v.enabled === true }
  } catch { /* use defaults */ }
  lockCache = { at: Date.now(), lock }
  return lock
}

// Prices of the paid plans, edited in /rafiixr → Billing. Paid as fixed-length
// passes (e.g. 30 days of Pro), so every payment is a clear, single charge.
export type PlanPrices = { pro: number; business: number; pro_days: number; business_days: number }

export const DEFAULT_PRICES: PlanPrices = { pro: 499, business: 1499, pro_days: 30, business_days: 30 }
let priceCache: { at: number; prices: PlanPrices } | null = null

const money = (v: unknown, fallback: number) => {
  const n = Number(v)
  return Number.isFinite(n) && n >= 1 && n <= 1_000_000 ? Math.round(n * 100) / 100 : fallback
}
const span = (v: unknown, fallback: number) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= 1 && n <= 3650 ? n : fallback
}

export async function loadPlanPrices(force = false): Promise<PlanPrices> {
  if (!force && priceCache && Date.now() - priceCache.at < 15_000) return priceCache.prices
  let prices = DEFAULT_PRICES
  try {
    const { data } = await supabaseAdmin().from('platform_settings').select('value').eq('key', 'plan_prices').maybeSingle()
    const v = data?.value as Partial<PlanPrices> | undefined
    if (v) {
      prices = {
        pro: money(v.pro, DEFAULT_PRICES.pro),
        business: money(v.business, DEFAULT_PRICES.business),
        pro_days: span(v.pro_days, DEFAULT_PRICES.pro_days),
        business_days: span(v.business_days, DEFAULT_PRICES.business_days),
      }
    }
  } catch { /* use defaults */ }
  priceCache = { at: Date.now(), prices }
  return prices
}

export function clearPlanPricesCache() { priceCache = null }
