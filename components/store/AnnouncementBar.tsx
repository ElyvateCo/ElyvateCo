'use client'
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

// The storefront header is fixed to the top of the viewport, so this bar has to
// be fixed too — otherwise the header simply covers it. Its height is published
// as --announce-h, which the navbar and the page content use to shift down.
export default function AnnouncementBar({ text }: { text: string | null }) {
  const [visible, setVisible] = useState(true)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = document.documentElement
    if (!text || !visible) {
      root.style.setProperty('--announce-h', '0px')
      return
    }
    const el = ref.current
    if (!el) return
    const apply = () => root.style.setProperty('--announce-h', `${el.offsetHeight}px`)
    apply()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(apply) : null
    ro?.observe(el)
    window.addEventListener('resize', apply)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', apply)
      root.style.setProperty('--announce-h', '0px')
    }
  }, [text, visible])

  if (!text || !visible) return null

  return (
    <div
      ref={ref}
      className="fixed top-0 inset-x-0 z-[60] bg-brand-600 text-white text-xs sm:text-sm font-medium py-2.5 px-4 text-center"
    >
      <span className="block px-8">{text}</span>
      <button
        onClick={() => setVisible(false)}
        aria-label="Dismiss announcement"
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-white/20 rounded-lg transition-colors"
      >
        <X size={13} />
      </button>
    </div>
  )
}
