import Link from 'next/link'
import type { ReactNode } from 'react'
import { ROOT_DOMAIN } from '@/lib/rootDomain'
import { LiquidGlass } from '@/components/ui/liquid-glass'

// Split-screen shell shared by /login and /signup.
//
// Left: a deep navy brand panel with a chunky white headline, a lime
// four-point star, a white preview card and a large violet star rising from
// the bottom corner. Right: the form on plain white, with the account-switch
// link at the top right and the legal links at the bottom.
//
// The panel is decorative and hidden below lg — on phones the form gets the
// whole screen with just the wordmark above it.

const NAVY = '#100D24'
const VIOLET = '#5B33F5'
const LIME = '#C8F135'

const DOMAIN = ROOT_DOMAIN || 'elyvateco.com'

function FourPointStar({ className, color }: { className?: string; color: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <path d="M50 0 C53 30 70 47 100 50 C70 53 53 70 50 100 C47 70 30 53 0 50 C30 47 47 30 50 0 Z" fill={color} />
    </svg>
  )
}

function BrandMark() {
  return (
    <div className="relative z-10 flex items-center">
      <span className="text-[19px] font-extrabold tracking-tight text-white">Elyvate</span>
    </div>
  )
}

const CHECKLIST = [
  'Your own storefront and address',
  'Products, orders and stock in one place',
  'Free to start, no credit card',
]

export default function AuthShell({ variant = 'login', children }: { variant?: 'login' | 'signup' | 'recovery' | 'shopper'; children: ReactNode }) {
  const isLogin = variant === 'login'
  const isSignup = variant === 'signup'
  const isRecovery = variant === 'recovery'
  const isShopper = variant === 'shopper'

  return (
    <div className="flex min-h-[100svh] bg-surface-0 lg:grid lg:grid-cols-[46%_54%]">
      {/* ── Brand panel ─────────────────────────────────────────── */}
      <aside
        className="relative hidden overflow-hidden px-12 py-10 lg:flex lg:flex-col xl:px-14"
        style={{ background: NAVY }}
      >
        <BrandMark />

        {/* small lime star beside the headline */}
        <FourPointStar color={LIME} className="absolute right-[18%] top-[13%] h-9 w-9" />

        <div className="relative z-10 mt-12 max-w-[420px]">
          {isRecovery ? (
            <>
              <h2 className="text-[44px] font-black leading-[1.02] tracking-[-0.035em] text-white xl:text-[52px]">
                Locked out?
                <br />
                We get you
                <br />
                back in.
              </h2>
              <p className="mt-5 max-w-[330px] text-[15px] leading-relaxed text-white/65">
                Enter your email. We send a secure link. Pick a new password and you are back in.
              </p>
            </>
          ) : isShopper ? (
            <>
              <h2 className="text-[44px] font-black leading-[1.02] tracking-[-0.035em] text-white xl:text-[52px]">
                Welcome back.
                <br />
                Your orders and
                <br />
                favorites wait.
              </h2>
              <p className="mt-5 max-w-[330px] text-[15px] leading-relaxed text-white/65">
                Sign in to track orders, save favorites and check out faster.
              </p>
            </>
          ) : isLogin ? (
            <>
              <h2 className="text-[44px] font-black leading-[1.02] tracking-[-0.035em] text-white xl:text-[52px]">
                Welcome back.
                <br />
                Your orders are
                <br />
                waiting.
              </h2>
              <p className="mt-5 max-w-[330px] text-[15px] leading-relaxed text-white/65">
                Pick up where you left off and keep your store moving.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-[44px] font-black leading-[1.02] tracking-[-0.035em] text-white xl:text-[52px]">
                Your storefront,
                <br />
                live in minutes.
              </h2>
              <p className="mt-5 max-w-[330px] text-[15px] leading-relaxed text-white/65">
                Sell online in Bangladesh with no code, no designer and no separate hosting bill.
              </p>
            </>
          )}
        </div>

        {/* preview card — liquid glass over the navy panel and violet star */}
        <LiquidGlass
          radius={20}
          bevelDepth={18}
          scale={44}
          aberration={4}
          frost={0.3}
          tint={0.84}
          fallbackClassName="bg-surface-0/90 backdrop-blur-xl"
          opaqueClassName="bg-surface-0"
          className="relative z-10 mt-9 w-full max-w-[400px] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] ring-1 ring-white/30"
          contentClassName="p-6"
        >
          {!isSignup ? (
            <>
              <p className="text-[11px] font-medium text-ink-secondary">Today</p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <p className="text-[30px] font-black leading-none tracking-tight text-ink-primary">
                  <span className="mr-0.5 text-[22px] font-bold">৳</span>18,450
                </p>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                  12 orders
                </span>
              </div>
              <div className="mt-5 divide-y divide-[#ECEBF2] border-t border-surface-300">
                <div className="flex items-center justify-between py-3 text-[13px]">
                  <span className="font-semibold text-ink-primary">#1042 Nusrat, Dhaka</span>
                  <span className="font-semibold text-emerald-700">bKash paid</span>
                </div>
                <div className="flex items-center justify-between py-3 text-[13px]">
                  <span className="font-semibold text-ink-primary">#1041 Imran, Chattogram</span>
                  <span className="font-semibold text-amber-600">On delivery</span>
                </div>
                <div className="flex items-center justify-between py-3 text-[13px]">
                  <span className="font-semibold text-ink-primary">#1040 Farhana, Sylhet</span>
                  <span className="font-semibold text-pink-600">Nagad paid</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="text-[11px] font-medium text-ink-secondary">Your store address</p>
              <p className="mt-1 truncate text-[20px] font-extrabold tracking-tight text-ink-primary">
                rahim-fashion.<span className="text-[#5B33F5]">{DOMAIN}</span>
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  { label: 'Cash on Delivery', dot: '#100D24' },
                  { label: 'bKash', dot: '#E2136E' },
                  { label: 'Nagad', dot: '#F58220' },
                ].map(p => (
                  <span
                    key={p.label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-surface-300 px-3 py-1.5 text-[12px] font-semibold text-ink-primary"
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: p.dot }} />
                    {p.label}
                  </span>
                ))}
              </div>
            </>
          )}
        </LiquidGlass>

        {isSignup && (
          <ul className="relative z-10 mt-8 space-y-3">
            {CHECKLIST.map(line => (
              <li key={line} className="flex items-center gap-2.5 text-[13.5px] font-semibold text-white">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="m4 12.5 5 5L20 6.5" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {line}
              </li>
            ))}
          </ul>
        )}

        {/* big violet star rising from the bottom corner */}
        <FourPointStar
          color={VIOLET}
          className="pointer-events-none absolute -bottom-[16%] right-[-18%] h-[440px] w-[520px] rotate-[8deg]"
        />
      </aside>

      {/* ── Form side ───────────────────────────────────────────── */}
      <main className="flex min-h-[100svh] flex-col bg-surface-0">
        <div className="flex items-center justify-between px-6 py-6 sm:px-10 lg:justify-end lg:px-12">
          <Link href="/" className="flex items-center text-[17px] font-extrabold tracking-tight text-ink-primary lg:hidden">
            Elyvate
          </Link>
          <p className="text-[13.5px] text-ink-secondary">
            {isShopper ? (
              <Link href="/" className="font-bold text-ink-primary underline decoration-[#5B33F5] decoration-2 underline-offset-[6px] hover:text-[#5B33F5]">
                Back to store
              </Link>
            ) : isRecovery ? (
              <>
                Remembered it?{' '}
                <Link href="/login" className="font-bold text-ink-primary underline decoration-[#5B33F5] decoration-2 underline-offset-[6px] hover:text-[#5B33F5]">
                  Log in
                </Link>
              </>
            ) : isLogin ? (
              <>
                New to Elyvate?{' '}
                <Link href="/signup" className="font-bold text-ink-primary underline decoration-[#5B33F5] decoration-2 underline-offset-[6px] hover:text-[#5B33F5]">
                  Start free
                </Link>
              </>
            ) : (
              <>
                Already have a store?{' '}
                <Link href="/login" className="font-bold text-ink-primary underline decoration-[#5B33F5] decoration-2 underline-offset-[6px] hover:text-[#5B33F5]">
                  Log in
                </Link>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 pb-6 sm:px-10">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>

        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 px-6 pb-7 pt-4 text-[12px] text-ink-secondary sm:px-10">
          <a href="/terms" className="hover:text-ink-primary">Terms</a>
          <a href="/privacy" className="hover:text-ink-primary">Privacy</a>
          <a href="/refund-policy" className="hover:text-ink-primary">Refunds</a>
          <a href="/acceptable-use" className="hover:text-ink-primary">Acceptable use</a>
        </div>
      </main>
    </div>
  )
}
