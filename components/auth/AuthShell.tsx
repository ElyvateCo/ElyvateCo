import Link from 'next/link'
import type { ReactNode } from 'react'
import { ROOT_DOMAIN } from '@/lib/rootDomain'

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
    <div className="relative z-10 flex items-center gap-2.5">
      <span
        className="grid h-9 w-9 place-items-center rounded-xl"
        style={{ background: `linear-gradient(140deg, #7C5CFF 0%, ${VIOLET} 100%)` }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2 C12.7 8.4 15.6 11.3 22 12 C15.6 12.7 12.7 15.6 12 22 C11.3 15.6 8.4 12.7 2 12 C8.4 11.3 11.3 8.4 12 2 Z" fill={LIME} />
        </svg>
      </span>
      <span className="text-[19px] font-extrabold tracking-tight text-white">Elyvate</span>
    </div>
  )
}

const CHECKLIST = [
  'Your own storefront and address',
  'Products, orders and stock in one place',
  'Free to start, no credit card',
]

export default function AuthShell({ variant = 'login', children }: { variant?: 'login' | 'signup'; children: ReactNode }) {
  const isLogin = variant === 'login'

  return (
    <div className="flex min-h-[100svh] bg-white lg:grid lg:grid-cols-[46%_54%]">
      {/* ── Brand panel ─────────────────────────────────────────── */}
      <aside
        className="relative hidden overflow-hidden px-12 py-10 lg:flex lg:flex-col xl:px-14"
        style={{ background: NAVY }}
      >
        <BrandMark />

        {/* small lime star beside the headline */}
        <FourPointStar color={LIME} className="absolute right-[18%] top-[13%] h-9 w-9" />

        <div className="relative z-10 mt-12 max-w-[420px]">
          {isLogin ? (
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

        {/* preview card */}
        <div className="relative z-10 mt-9 w-full max-w-[400px] rounded-[20px] bg-white p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)]">
          {isLogin ? (
            <>
              <p className="text-[11px] font-medium text-[#6B6880]">Today</p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <p className="text-[30px] font-black leading-none tracking-tight text-[#100D24]">
                  <span className="mr-0.5 text-[22px] font-bold">৳</span>18,450
                </p>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                  12 orders
                </span>
              </div>
              <div className="mt-5 divide-y divide-[#ECEBF2] border-t border-[#ECEBF2]">
                <div className="flex items-center justify-between py-3 text-[13px]">
                  <span className="font-semibold text-[#100D24]">#1042 Nusrat, Dhaka</span>
                  <span className="font-semibold text-emerald-700">bKash paid</span>
                </div>
                <div className="flex items-center justify-between py-3 text-[13px]">
                  <span className="font-semibold text-[#100D24]">#1041 Imran, Chattogram</span>
                  <span className="font-semibold text-amber-600">On delivery</span>
                </div>
                <div className="flex items-center justify-between py-3 text-[13px]">
                  <span className="font-semibold text-[#100D24]">#1040 Farhana, Sylhet</span>
                  <span className="font-semibold text-pink-600">Nagad paid</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="text-[11px] font-medium text-[#6B6880]">Your store address</p>
              <p className="mt-1 truncate text-[20px] font-extrabold tracking-tight text-[#100D24]">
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEBF2] px-3 py-1.5 text-[12px] font-semibold text-[#100D24]"
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: p.dot }} />
                    {p.label}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        {!isLogin && (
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
      <main className="flex min-h-[100svh] flex-col bg-white">
        <div className="flex items-center justify-between px-6 py-6 sm:px-10 lg:justify-end lg:px-12">
          <Link href="/" className="flex items-center gap-2 text-[17px] font-extrabold tracking-tight text-[#100D24] lg:hidden">
            <span
              className="grid h-8 w-8 place-items-center rounded-lg"
              style={{ background: `linear-gradient(140deg, #7C5CFF 0%, ${VIOLET} 100%)` }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2 C12.7 8.4 15.6 11.3 22 12 C15.6 12.7 12.7 15.6 12 22 C11.3 15.6 8.4 12.7 2 12 C8.4 11.3 11.3 8.4 12 2 Z" fill={LIME} />
              </svg>
            </span>
            Elyvate
          </Link>
          <p className="text-[13.5px] text-[#6B6880]">
            {isLogin ? (
              <>
                New to Elyvate?{' '}
                <Link href="/signup" className="font-bold text-[#100D24] underline decoration-[#5B33F5] decoration-2 underline-offset-[6px] hover:text-[#5B33F5]">
                  Start free
                </Link>
              </>
            ) : (
              <>
                Already have a store?{' '}
                <Link href="/login" className="font-bold text-[#100D24] underline decoration-[#5B33F5] decoration-2 underline-offset-[6px] hover:text-[#5B33F5]">
                  Log in
                </Link>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 pb-6 sm:px-10">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>

        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 px-6 pb-7 pt-4 text-[12px] text-[#6B6880] sm:px-10">
          <a href="/terms" className="hover:text-[#100D24]">Terms</a>
          <a href="/privacy" className="hover:text-[#100D24]">Privacy</a>
          <a href="/refund-policy" className="hover:text-[#100D24]">Refunds</a>
          <a href="/acceptable-use" className="hover:text-[#100D24]">Acceptable use</a>
        </div>
      </main>
    </div>
  )
}
