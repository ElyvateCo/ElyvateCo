'use client'

/**
 * FloatingCharacter — a polished 2D animated blue character (bodybuilder
 * inspired) fixed near the bottom of the viewport. Decorative only: no
 * speech bubbles, no platform messaging, no scroll-driven movement.
 */
export default function FloatingCharacter() {
  return (
    <div
      className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50 select-none pointer-events-none"
      aria-hidden="true"
      style={{ width: 150, height: 210 }}
    >
      <div className="char-wrap w-full h-full">
        <svg
          viewBox="0 0 150 210"
          width="150"
          height="210"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Blue bodybuilder character"
        >
          <defs>
            <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="55%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
            <linearGradient id="headGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93c5fd" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
            <linearGradient id="armGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1e40af" />
              <stop offset="50%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#1e40af" />
            </linearGradient>
            <filter id="dropShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur in="SourceAlpha" stdDeviation="3" />
              <feOffset dx="0" dy="4" />
              <feComponentTransfer>
                <feFuncA type="linear" slope="0.35" />
              </feComponentTransfer>
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* ground shadow */}
          <ellipse cx="75" cy="205" rx="46" ry="6" fill="#0f172a" opacity="0.25" />

          {/* glow */}
          <ellipse cx="75" cy="110" rx="62" ry="90" fill="#3b82f6" opacity="0.12" filter="url(#softGlow)" />

          <g filter="url(#dropShadow)">
            {/* legs */}
            <rect x="56" y="132" width="16" height="58" rx="8" fill="url(#bodyGrad)" />
            <rect x="78" y="132" width="16" height="58" rx="8" fill="url(#bodyGrad)" />
            {/* feet */}
            <ellipse cx="64" cy="192" rx="11" ry="5" fill="#1e3a8a" />
            <ellipse cx="86" cy="192" rx="11" ry="5" fill="#1e3a8a" />

            {/* torso */}
            <path
              d="M40,66 C34,92 44,130 52,136 L98,136 C106,130 116,92 110,66 Z"
              fill="url(#bodyGrad)"
            />
            {/* pecs */}
            <ellipse cx="62" cy="80" rx="13" ry="11" fill="#3b82f6" opacity="0.55" />
            <ellipse cx="88" cy="80" rx="13" ry="11" fill="#3b82f6" opacity="0.55" />
            {/* abs lines */}
            <line x1="75" y1="95" x2="75" y2="130" stroke="#1e3a8a" strokeWidth="1.2" opacity="0.5" />
            <line x1="60" y1="102" x2="90" y2="102" stroke="#1e3a8a" strokeWidth="1" opacity="0.4" />
            <line x1="60" y1="114" x2="90" y2="114" stroke="#1e3a8a" strokeWidth="1" opacity="0.4" />
            <line x1="60" y1="126" x2="90" y2="126" stroke="#1e3a8a" strokeWidth="1" opacity="0.4" />

            {/* left arm (flexed, fist on hip) */}
            <g className="arm-left">
              <path d="M40,68 C22,76 18,96 26,108 C34,120 44,122 52,118" stroke="url(#armGrad)" strokeWidth="18" strokeLinecap="round" fill="none" />
              <circle cx="50" cy="118" r="9" fill="#2563eb" />
              {/* bicep highlight */}
              <ellipse cx="34" cy="90" rx="6" ry="9" fill="#60a5fa" opacity="0.35" />
            </g>

            {/* right arm (flexed, fist on hip) */}
            <g className="arm-right">
              <path d="M110,68 C128,76 132,96 124,108 C116,120 106,122 98,118" stroke="url(#armGrad)" strokeWidth="18" strokeLinecap="round" fill="none" />
              <circle cx="100" cy="118" r="9" fill="#2563eb" />
              <ellipse cx="116" cy="90" rx="6" ry="9" fill="#60a5fa" opacity="0.35" />
            </g>

            {/* neck */}
            <rect x="68" y="56" width="14" height="14" rx="4" fill="#3b82f6" />

            {/* head */}
            <circle cx="75" cy="34" r="24" fill="url(#headGrad)" />
            {/* hair */}
            <path d="M52,26 C54,10 96,10 98,26 C96,18 54,18 52,26 Z" fill="#1e3a8a" opacity="0.85" />
            <path d="M56,22 C60,12 90,12 94,22" stroke="#1e3a8a" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
            {/* ears */}
            <ellipse cx="52" cy="34" rx="4" ry="6" fill="#2563eb" />
            <ellipse cx="98" cy="34" rx="4" ry="6" fill="#2563eb" />

            {/* eyes */}
            <g className="eyes">
              <ellipse cx="66" cy="32" rx="5" ry="6" fill="#ffffff" />
              <ellipse cx="84" cy="32" rx="5" ry="6" fill="#ffffff" />
              <circle cx="67" cy="33" r="2.6" fill="#0f172a" />
              <circle cx="85" cy="33" r="2.6" fill="#0f172a" />
              <circle cx="68" cy="31" r="1" fill="#ffffff" />
              <circle cx="86" cy="31" r="1" fill="#ffffff" />
            </g>
            {/* eyebrows */}
            <path d="M60,24 C63,22 69,22 72,24" stroke="#1e3a8a" strokeWidth="1.6" strokeLinecap="round" fill="none" />
            <path d="M78,24 C81,22 87,22 90,24" stroke="#1e3a8a" strokeWidth="1.6" strokeLinecap="round" fill="none" />
            {/* nose */}
            <path d="M75,36 C74,39 76,39 75,41" stroke="#1e3a8a" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.6" />
            {/* smile */}
            <path d="M66,44 C70,49 80,49 84,44" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            {/* teeth hint */}
            <path d="M68,45 L82,45" stroke="#ffffff" strokeWidth="1.5" opacity="0.6" />
          </g>
        </svg>
      </div>

      <style>{`
        .char-wrap { animation: charBreathe 3.2s ease-in-out infinite; transform-origin: 50% 100%; }
        @keyframes charBreathe {
          0%, 100% { transform: translateY(0) scaleY(1); }
          50% { transform: translateY(-4px) scaleY(1.02); }
        }
        .eyes { animation: charBlink 4.6s ease-in-out infinite; transform-origin: 75px 32px; }
        @keyframes charBlink {
          0%, 92%, 100% { transform: scaleY(1); }
          95% { transform: scaleY(0.12); }
        }
        .arm-left, .arm-right { animation: armFlex 2.4s ease-in-out infinite; transform-origin: 75px 80px; }
        @keyframes armFlex {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.03); }
        }
        @media (prefers-reduced-motion: reduce) {
          .char-wrap, .eyes, .arm-left, .arm-right { animation: none; }
        }
      `}</style>
    </div>
  )
}
