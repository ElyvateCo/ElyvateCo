'use client'

/**
 * FloatingCharacter — the Elyvate mascot overlay.
 *
 * Uses the hand-animated character (transparent looping WebP) and sits fixed
 * near the bottom-right corner. Decorative only: no speech bubbles, no
 * platform messaging, no scroll-driven movement.
 */
export default function FloatingCharacter() {
  return (
    <div
      className="fixed bottom-3 right-3 md:bottom-4 md:right-4 z-50 select-none pointer-events-none"
      aria-hidden="true"
    >
      <picture>
        {/* Static frame for people who prefer reduced motion. */}
        <source media="(prefers-reduced-motion: reduce)" srcSet="/mascot/mascot-still.png" />
        <img
          src="/mascot/mascot.webp"
          alt=""
          width={208}
          height={133}
          loading="lazy"
          decoding="async"
          className="block w-[104px] md:w-[124px] h-auto"
          draggable={false}
        />
      </picture>
    </div>
  )
}
