'use client'

/**
 * FloatingCharacter — a small, simple, cute 2D blue character (mascot style)
 * fixed near the bottom of the viewport. Decorative only: no speech bubbles,
 * no platform messaging, no scroll-driven movement.
 */
export default function FloatingCharacter() {
  return (
    <div
      className="fixed bottom-3 right-3 md:bottom-5 md:right-5 z-50 select-none pointer-events-none"
      aria-hidden="true"
      style={{ width: 96, height: 120 }}
    >
      <div className="char-wrap w-full h-full">
        <svg
          viewBox="0 0 96 120"
          width="96"
          height="120"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Cute blue character"
        >
          <defs>
            <linearGradient id="cBody" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93c5fd" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
            <linearGradient id="cHead" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#bfdbfe" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
            <filter id="cShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur in="SourceAlpha" stdDeviation="2" />
              <feOffset dx="0" dy="3" />
              <feComponentTransfer>
                <feFuncA type="linear" slope="0.3" />
              </feComponentTransfer>
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* ground shadow */}
          <ellipse cx="48" cy="116" rx="26" ry="4" fill="#0f172a" opacity="0.2" />

          <g filter="url(#cShadow)">
            {/* legs */}
            <rect x="34" y="86" width="11" height="24" rx="5" fill="url(#cBody)" />
            <rect x="51" y="86" width="11" height="24" rx="5" fill="url(#cBody)" />
            {/* feet */}
            <ellipse cx="39" cy="112" rx="8" ry="4" fill="#1e3a8a" />
            <ellipse cx="57" cy="112" rx="8" ry="4" fill="#1e3a8a" />

            {/* body (small, rounded) */}
            <ellipse cx="48" cy="74" rx="20" ry="18" fill="url(#cBody)" />

            {/* arms (small, stubby) */}
            <ellipse cx="26" cy="74" rx="7" ry="9" fill="#3b82f6" />
            <ellipse cx="70" cy="74" rx="7" ry="9" fill="#3b82f6" />

            {/* head (big, cute) */}
            <circle cx="48" cy="40" r="30" fill="url(#cHead)" />

            {/* hair tuft */}
            <path d="M30,22 C34,10 62,10 66,22 C60,14 36,14 30,22 Z" fill="#1e3a8a" opacity="0.8" />

            {/* ears */}
            <ellipse cx="22" cy="40" rx="5" ry="7" fill="#2563eb" />
            <ellipse cx="74" cy="40" rx="5" ry="7" fill="#2563eb" />

            {/* eyes (big, cute) */}
            <g className="eyes">
              <ellipse cx="38" cy="40" rx="7" ry="8" fill="#ffffff" />
              <ellipse cx="58" cy="40" rx="7" ry="8" fill="#ffffff" />
              <circle cx="39" cy="41" r="4" fill="#0f172a" />
              <circle cx="59" cy="41" r="4" fill="#0f172a" />
              <circle cx="40" cy="39" r="1.5" fill="#ffffff" />
              <circle cx="60" cy="39" r="1.5" fill="#ffffff" />
            </g>

            {/* blush */}
            <ellipse cx="30" cy="50" rx="6" ry="3" fill="#fca5a5" opacity="0.45" />
            <ellipse cx="66" cy="50" rx="6" ry="3" fill="#fca5a5" opacity="0.45" />

            {/* smile (cute) */}
            <path d="M40,52 C44,58 52,58 56,52" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        </svg>
      </div>

      <style>{`
        .char-wrap { animation: charBounce 2.6s ease-in-out infinite; transform-origin: 50% 100%; }
        @keyframes charBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        .eyes { animation: charBlink 4s ease-in-out infinite; transform-origin: 48px 40px; }
        @keyframes charBlink {
          0%, 90%, 100% { transform: scaleY(1); }
          94% { transform: scaleY(0.1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .char-wrap, .eyes { animation: none; }
        }
      `}</style>
    </div>
  )
}
