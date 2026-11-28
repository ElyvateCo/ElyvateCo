'use client'
import Link from 'next/link'
import { Instagram, Facebook } from 'lucide-react'
import { useStoreTheme } from '@/lib/storeThemeContext'

const TikTokIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.69a8.26 8.26 0 0 0 4.83 1.54V6.78a4.85 4.85 0 0 1-1.07-.09z"/>
  </svg>
)

const SHOP    = [['All Products', '/products'], ['New Arrivals', '/products'], ['Track Order', '/track-order']]
const SUPPORT = [['Contact Us', '/contact'], ['Shipping Policy', '/shipping-policy'], ['Returns & Refunds', '/returns-policy']]
const LEGAL   = [['Privacy Policy', '/privacy-policy'], ['Terms of Service', '/privacy-policy']]

const linkCls = 'text-sm opacity-70 hover:opacity-100 transition-opacity'

// Colors come from the theme (--footer-bg / --footer-fg), the layout from the
// theme's footer variant: dark / light (4 columns) or minimal (one row).
export default function Footer() {
  const { theme, brand } = useStoreTheme()
  const variant = theme.layout.footer
  const year = new Date().getFullYear()

  const socials = [
    { url: brand.instagramUrl, label: 'Instagram', icon: <Instagram size={15} /> },
    { url: brand.tiktokUrl,    label: 'TikTok',    icon: <TikTokIcon /> },
    { url: brand.facebookUrl,  label: 'Facebook',  icon: <Facebook size={15} /> },
  ].filter(s => !!s.url)

  const socialRow = socials.length > 0 && (
    <div className="flex items-center gap-3">
      {socials.map(s => (
        <a key={s.label} href={s.url!} target="_blank" rel="noopener noreferrer" aria-label={s.label}
          className="footer-chip w-8 h-8 rounded-xl flex items-center justify-center">
          {s.icon}
        </a>
      ))}
    </div>
  )

  const rootStyle = { background: 'var(--footer-bg, #111111)', color: 'var(--footer-fg, #ffffff)' }

  if (variant === 'minimal') {
    return (
      <footer style={rootStyle} className="border-t footer-rule">
        <div className="container-xl section-pad py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <p className="font-display text-xl font-semibold">{brand.name}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {[...SHOP.slice(0, 1), ...SUPPORT.slice(0, 1), ['Shipping', '/shipping-policy'], ['Returns', '/returns-policy'], ['Privacy', '/privacy-policy']].map(([label, href]) => (
              <li key={label}><Link href={href} className={linkCls}>{label}</Link></li>
            ))}
          </ul>
          <p className="text-xs opacity-50">© {year} {brand.name}</p>
        </div>
      </footer>
    )
  }

  return (
    <footer style={rootStyle} className={variant === 'light' ? 'border-t footer-rule' : ''}>
      <div className="container-xl section-pad py-14">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <p className="font-display text-2xl font-semibold mb-3">{brand.name}</p>
            {brand.tagline && <p className="text-sm opacity-60 leading-relaxed mb-5">{brand.tagline}</p>}
            {socialRow}
          </div>

          {([['Shop', SHOP], ['Support', SUPPORT], ['Legal', LEGAL]] as const).map(([title, items]) => (
            <div key={title}>
              <p className="text-xs font-semibold opacity-50 uppercase tracking-widest mb-4">{title}</p>
              <ul className="space-y-2.5">
                {items.map(([label, href]) => (
                  <li key={label}><Link href={href} className={linkCls}>{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t footer-rule mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs opacity-50">© {year} {brand.name}. All rights reserved.</p>
          <p className="text-xs opacity-50">Payments secured by 2Checkout · SSL encrypted</p>
        </div>
      </div>
    </footer>
  )
}
