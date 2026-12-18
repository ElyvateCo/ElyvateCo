import Link from 'next/link'
import { LEGAL_PLACEHOLDER } from '@/lib/legalDefaults'

// Shared shell for the platform's legal pages (/terms, /privacy, /refund-policy,
// /acceptable-use). Keeping the chrome in one place means the four pages stay
// visually identical and cross-link to each other.
const LEGAL_LINKS = [
  { href: '/terms', label: 'Terms of Service' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/refund-policy', label: 'Refund Policy' },
  { href: '/acceptable-use', label: 'Acceptable Use' },
]

export default function LegalPage({
  title,
  updated,
  draftNote,
  children,
}: {
  title: string
  updated: string
  draftNote?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-surface-0 text-ink-primary">
      <header className="sticky top-0 z-30 bg-surface-0/90 backdrop-blur border-b border-surface-200">
        <div className="container-xl section-pad h-16 flex items-center justify-between">
          <Link href="/" className="font-display text-xl font-semibold">Elyvate</Link>
          <nav className="flex items-center gap-4 sm:gap-6 text-sm text-ink-secondary">
            <Link href="/terms" className="hover:text-ink-primary">Terms</Link>
            <Link href="/privacy" className="hover:text-ink-primary">Privacy</Link>
            <Link href="/signup" className="btn-primary !px-4 !py-2">Start free</Link>
          </nav>
        </div>
      </header>

      <main className="container-xl section-pad py-12 md:py-16">
        <div className="max-w-3xl mx-auto">
          <p className="text-brand-600 text-xs font-semibold uppercase tracking-widest mb-2">Legal</p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold">{title}</h1>
          <p className="text-sm text-ink-muted mt-2">Last updated {updated}</p>

          {draftNote && (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
              <strong>Still in draft:</strong> some business details are not filled in yet. They show as{' '}
              <code>[brackets]</code>. The platform owner can fill them in under{' '}
              <strong>Main admin → Legal pages</strong>, and they appear here at once. The wording below is a
              starting point written for Elyvate, not legal advice — have it checked locally before you rely on it.
            </div>
          )}

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-secondary">{children}</div>

          <nav className="mt-12 pt-6 border-t border-surface-200 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {LEGAL_LINKS.map(l => (
              <Link key={l.href} href={l.href} className="text-ink-muted hover:text-brand-700">{l.label}</Link>
            ))}
          </nav>
        </div>
      </main>
    </div>
  )
}

export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-lg font-semibold text-ink-primary mt-8 first:mt-0">{children}</h2>
}

export function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-2">{children}</p>
}

// Contact block at the foot of a legal page. Shows the saved business details,
// or a [bracket] placeholder while the owner has not filled them in yet.
export function LegalContact({ name, address, phone, email }: { name: string; address: string; phone?: string; email: string }) {
  return (
    <P>
      <strong>{name || LEGAL_PLACEHOLDER.legalName}</strong>
      <br />
      <strong>{address || LEGAL_PLACEHOLDER.address}</strong>
      {phone !== undefined && (
        <>
          <br />
          <strong>{phone || LEGAL_PLACEHOLDER.phone}</strong>
        </>
      )}
      <br />
      <a href={`mailto:${email}`} className="text-brand-700 underline">{email}</a>
    </P>
  )
}

export function UL({ children }: { children: React.ReactNode }) {
  return <ul className="mt-2 list-disc pl-5 space-y-1.5">{children}</ul>
}
