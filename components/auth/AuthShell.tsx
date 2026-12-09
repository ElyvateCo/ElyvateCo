import Link from 'next/link'
import type { ReactNode } from 'react'
import { ROOT_DOMAIN } from '@/lib/rootDomain'

// Split-screen shell shared by /login and /signup.
//
// Left: the brand panel. A deep indigo gradient with slowly drifting water
// crests along the bottom (same wave language as the landing hero), the
// mascot, and a glass card showing what a live storefront looks like.
// Right: the form, on a calm surface so the fields are the only thing
// competing for attention.
//
// The panel is decorative and hidden below lg — on phones the form gets the
// whole screen with just the wordmark above it.

const WAVE =
  'M0,30 C75,12 150,48 300,30 C450,12 525,48 600,30 C675,12 750,48 900,30 C1050,12 1125,48 1200,30 L1200,60 L0,60 Z'

const HIGHLIGHTS = [
  'Your own storefront and subdomain',
  'Products, orders and stock in one place',
  'bKash, Nagad and cash on delivery, ready to go',
]

export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100svh] bg-surface-50 lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* ── Brand panel ─────────────────────────────────────────── */}
      <aside className="relative hidden overflow-hidden bg-[linear-gradient(165deg,rgb(var(--color-brand-600))_0%,rgb(var(--color-brand-800))_48%,#0d0f22_100%)] p-10 lg:flex lg:flex-col xl:p-14">
        {/* soft light */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-400/30 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-1/3 h-72 w-72 rounded-full bg-brand-300/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-2.5 text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 3c3.5 3.2 5.5 6.5 5.5 9.3A5.5 5.5 0 0 1 12 18a5.5 5.5 0 0 1-5.5-5.7C6.5 9.5 8.5 6.2 12 3Z" fill="white" opacity="0.95" />
              <path d="M12 21v-4" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">Elyvate</span>
        </div>

        <div className="relative z-10 my-auto max-w-md py-10">
          <h2 className="font-display text-4xl font-semibold leading-[1.08] text-white xl:text-[2.75rem]">
            Your storefront,
            <br />
            <span className="text-brand-200">live in minutes.</span>
          </h2>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/70">
            Everything you need to sell online in Bangladesh — no code, no designer,
            no separate hosting bill.
          </p>

          <ul className="mt-8 space-y-3">
            {HIGHLIGHTS.map(line => (
              <li key={line} className="flex items-start gap-3 text-sm text-white/85">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/20">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="m4 12.5 5 5L20 6.5" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                {line}
              </li>
            ))}
          </ul>
        </div>

        {/* placeholder storefront card */}
        <div className="relative z-10 max-w-sm rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-white/60">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
            Store online
          </div>
          <p className="mt-2 truncate font-mono text-sm text-white">myshop.{ROOT_DOMAIN || 'elyvateco.com'}</p>
          <p className="mt-1 text-xs leading-relaxed text-white/50">
            Products, orders and payments in one dashboard.
          </p>
        </div>

        {/* mascot */}
        <img
          src="/mascot/mascot-still.png"
          alt=""
          width={320}
          height={204}
          draggable={false}
          className="pointer-events-none absolute -bottom-6 right-2 hidden w-48 select-none opacity-90 drop-shadow-2xl xl:block"
        />

        {/* water crests along the bottom edge */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40">
          <style>{`
            @keyframes auth-wave-x { from { transform: translate3d(0,0,0) } to { transform: translate3d(-50%,0,0) } }
            .auth-wave-a { animation: auth-wave-x 15s linear infinite }
            .auth-wave-b { animation: auth-wave-x 10s linear infinite reverse }
            @media (prefers-reduced-motion: reduce) { .auth-wave-a, .auth-wave-b { animation: none } }
          `}</style>
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(to_top,rgb(var(--color-brand-900))_10%,rgb(var(--color-brand-800)/0.55)_60%,transparent)]" />
          <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="auth-wave-a absolute bottom-[38%] left-0 h-[38px] w-[200%]">
            <path d={WAVE} fill="rgb(var(--color-brand-500))" opacity="0.35" />
          </svg>
          <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="auth-wave-b absolute bottom-[30%] left-0 h-[26px] w-[200%]">
            <path d={WAVE} fill="rgb(var(--color-brand-400))" opacity="0.5" />
          </svg>
        </div>
      </aside>

      {/* ── Form side ───────────────────────────────────────────── */}
      <main className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-10 sm:px-8">
        <Link href="/" className="mb-8 font-display text-xl font-semibold lg:hidden">
          Elyvate
        </Link>
        <div className="w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  )
}
