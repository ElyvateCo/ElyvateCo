// Business details shown on the platform's legal pages (/terms, /privacy,
// /refund-policy, /acceptable-use). Pure helpers only — no server imports —
// so client components (the admin editor) can use them safely.
export type LegalDetails = {
  legalName: string      // registered business or owner name
  address: string        // business address
  phone: string          // contact phone number
  email: string          // support email used on every legal page
  refundDays: number     // days to ask for a plan refund after a charge
  noticeDays: number     // days of notice before the platform closes
  replyDays: number      // business days to answer a refund request
  updated: string | null // ISO time when the details were last saved
}

export const DEFAULT_LEGAL: LegalDetails = {
  legalName: '',
  address: '',
  phone: '',
  email: 'support@elyvateco.com',
  refundDays: 7,
  noticeDays: 30,
  replyDays: 3,
  updated: null,
}

// The text shown on the page before the owner fills a field.
export const LEGAL_PLACEHOLDER = {
  legalName: '[Your legal business name]',
  address: '[Business address]',
  phone: '[Phone number]',
}
const DEFAULT_UPDATED_TEXT = '8 December 2026'

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
const days = (v: unknown, fallback: number) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= 1 && n <= 365 ? n : fallback
}

// Turn anything into safe details. Optional fields fall back to the saved or
// default value, so a partial body never wipes filled details.
export function sanitizeLegal(input: unknown, base: LegalDetails = DEFAULT_LEGAL): LegalDetails {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const emailRaw = o.email === undefined ? base.email : clean(o.email, 120).toLowerCase()
  const email = emailRaw && isEmail(emailRaw) ? emailRaw : base.email
  return {
    legalName: o.legalName === undefined ? base.legalName : clean(o.legalName, 120),
    address: o.address === undefined ? base.address : clean(o.address, 240),
    phone: o.phone === undefined ? base.phone : clean(o.phone, 40),
    email,
    refundDays: o.refundDays === undefined ? base.refundDays : days(o.refundDays, base.refundDays),
    noticeDays: o.noticeDays === undefined ? base.noticeDays : days(o.noticeDays, base.noticeDays),
    replyDays: o.replyDays === undefined ? base.replyDays : days(o.replyDays, base.replyDays),
    updated: base.updated,
  }
}

// Labels of the fields still empty. Empty list = the pages are complete.
export function missingLegalFields(d: LegalDetails): string[] {
  const out: string[] = []
  if (!d.legalName) out.push('Legal business name')
  if (!d.address) out.push('Business address')
  if (!d.phone) out.push('Phone number')
  if (!d.email) out.push('Support email')
  return out
}

// "18 December 2026" for the "Last updated" line on the legal pages.
export function legalUpdatedText(iso: string | null): string {
  if (!iso) return DEFAULT_UPDATED_TEXT
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return DEFAULT_UPDATED_TEXT
  const date = new Date(t)
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

export const legalNameText = (d: LegalDetails) => d.legalName || LEGAL_PLACEHOLDER.legalName
export const legalAddressText = (d: LegalDetails) => d.address || LEGAL_PLACEHOLDER.address
export const legalPhoneText = (d: LegalDetails) => d.phone || LEGAL_PLACEHOLDER.phone

// A small "N days" / "N business days" text with the right singular/plural.
export function dayText(n: number, unit: 'day' | 'business day' = 'day'): string {
  return `${n} ${unit}${n === 1 ? '' : 's'}`
}