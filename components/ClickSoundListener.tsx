'use client'
import { useEffect } from 'react'
import { playClickSound } from '@/lib/clickSound'

// One listener for the whole app: any button press makes the same soft click.
// Covers real <button> elements, role="button" controls, submit/reset inputs
// and links styled as buttons. Disabled controls and anything marked with
// data-click-sound="off" stay silent.

const BUTTON_SELECTOR =
  'button, [role="button"], input[type="submit"], input[type="button"], input[type="reset"], a.btn-primary, a.btn-secondary, a.btn-outline'

function isDisabled(el: Element): boolean {
  if ((el as HTMLButtonElement).disabled) return true
  if (el.getAttribute('aria-disabled') === 'true') return true
  return el.closest('fieldset[disabled]') !== null
}

export default function ClickSoundListener() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.button !== 0) return
      const target = event.target instanceof Element ? event.target : null
      if (!target) return
      const el = target.closest(BUTTON_SELECTOR)
      if (!el || isDisabled(el)) return
      if (el.closest('[data-click-sound="off"]')) return
      playClickSound()
    }

    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  return null
}
