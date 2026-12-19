import type { CSSProperties } from 'react'

// Shared look for the auth forms, so /login, /signup and the reset pages match.
export const AUTH_FIELD =
  'w-full rounded-[14px] border-2 border-surface-300 bg-surface-0 px-4 py-3.5 text-[15px] text-ink-primary placeholder:text-ink-muted outline-none transition focus:border-[#5B33F5] focus:ring-4 focus:ring-[#5B33F5]/15 disabled:opacity-60'

export const AUTH_BUTTON_STYLE: CSSProperties = {
  background: 'linear-gradient(180deg, #7052F8 0%, #5B33F5 100%)',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 8px 20px -8px rgba(91,51,245,0.7)',
}

export const AUTH_BUTTON =
  'flex w-full items-center justify-center gap-2 rounded-[14px] px-6 py-4 text-[15px] font-bold text-white transition duration-150 active:scale-[0.985] disabled:opacity-60'

export const AUTH_ERROR =
  'rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 break-words dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300'
