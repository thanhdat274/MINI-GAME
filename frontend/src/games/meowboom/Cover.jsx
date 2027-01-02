import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="mb2-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2c164d" />
          <stop offset="55%" stopColor="#5c1f6e" />
          <stop offset="100%" stopColor="#c83e4d" />
        </linearGradient>
        <radialGradient id="mb2-glow" cx="52%" cy="46%" r="48%">
          <stop offset="0%" stopColor="#ffda50" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#ff7a3d" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#ff7a3d" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Background */}
      <rect width="260" height="156" fill="url(#mb2-bg)" />
      <circle cx="134" cy="72" r="78" fill="url(#mb2-glow)" />

      {/* Comic burst rays */}
      <path
        fill="#ffda50"
        opacity="0.22"
        d="M134 74 114 0h18l2 74 28-74h18l-46 74 82-54 12 15-94 39 126 6v17l-126-23 98 62-16 14-82-76 32 82h-18l-14-82-36 82H80l54-82-92 58-12-16 104-42L0 86V68l134 6L34 14 48 0Z"
      />

      {/* Fanned colorful action cards behind cat */}
      <g transform="translate(52 96) rotate(-26)">
        <rect x="-20" y="-32" width="40" height="58" rx="6" fill="#38bdf8" stroke="#201d35" strokeWidth="2.5" />
        <rect x="-15" y="-27" width="30" height="48" rx="3" fill="#e0f2fe" />
        <path d="M-6 -6 L4 2 L-6 10 M4 -6 L12 2 L4 10" fill="none" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g transform="translate(208 94) rotate(24)">
        <rect x="-20" y="-32" width="40" height="58" rx="6" fill="#f59e0b" stroke="#201d35" strokeWidth="2.5" />
        <rect x="-15" y="-27" width="30" height="48" rx="3" fill="#fef3c7" />
        <path d="M2 -12 L-8 3 H1 L-3 15 L9 -1 H0 Z" fill="#d97706" />
      </g>
      <g transform="translate(226 116) rotate(40)">
        <rect x="-18" y="-28" width="36" height="52" rx="6" fill="#10b981" stroke="#201d35" strokeWidth="2.5" />
        <rect x="-13" y="-23" width="26" height="42" rx="3" fill="#d1fae5" />
        <path d="M0 -11 L10 -6 V3 C10 10 5 14 0 16 C-5 14 -10 10 -10 3 V-6 Z" fill="#059669" />
      </g>
      <g transform="translate(34 118) rotate(-42)">
        <rect x="-18" y="-28" width="36" height="52" rx="6" fill="#a855f7" stroke="#201d35" strokeWidth="2.5" />
        <rect x="-13" y="-23" width="26" height="42" rx="3" fill="#f3e8ff" />
        <ellipse cx="0" cy="2" rx="10" ry="6" fill="#7e22ce" />
        <circle cx="0" cy="2" r="3" fill="#fef08a" />
      </g>

      {/* Chaotic cartoon orange cat */}
      <g transform="translate(124 88)">
        {/* Ears */}
        <path d="M-34 -34 L-40 -62 L-14 -46 Z" fill="#fb923c" stroke="#201d35" strokeWidth="3" strokeLinejoin="round" />
        <path d="M-32 -39 L-35 -54 L-19 -45 Z" fill="#fda4af" />
        <path d="M34 -34 L40 -62 L14 -46 Z" fill="#fb923c" stroke="#201d35" strokeWidth="3" strokeLinejoin="round" />
        <path d="M32 -39 L35 -54 L19 -45 Z" fill="#fda4af" />

        {/* Body & Head */}
        <ellipse cx="0" cy="22" rx="38" ry="34" fill="#fb923c" stroke="#201d35" strokeWidth="3" />
        <ellipse cx="0" cy="28" rx="22" ry="20" fill="#ffedd5" />
        <ellipse cx="0" cy="-14" rx="40" ry="33" fill="#fb923c" stroke="#201d35" strokeWidth="3" />

        {/* Forehead stripes */}
        <path d="M-8 -45 L-4 -34 M0 -47 L0 -33 M8 -45 L4 -34" stroke="#c2410c" strokeWidth="3" strokeLinecap="round" />

        {/* Wide chaotic eyes */}
        <circle cx="-15" cy="-17" r="10.5" fill="#ffffff" stroke="#201d35" strokeWidth="2.5" />
        <circle cx="15" cy="-17" r="11.5" fill="#ffffff" stroke="#201d35" strokeWidth="2.5" />
        <circle cx="-13" cy="-16" r="4.2" fill="#201d35" />
        <circle cx="13" cy="-18" r="5" fill="#201d35" />
        <circle cx="-11.5" cy="-18" r="1.5" fill="#ffffff" />
        <circle cx="14.5" cy="-20" r="1.8" fill="#ffffff" />

        {/* Nose & mischievous grin */}
        <path d="M-4 -6 L4 -6 L0 -1 Z" fill="#f43f5e" />
        <path d="M-11 2 Q0 12 11 2" fill="none" stroke="#201d35" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M-5 5 L-3 9 L-1 5 M5 5 L3 9 L1 5" fill="#ffffff" stroke="#201d35" strokeWidth="1.2" strokeLinejoin="round" />

        {/* Whiskers */}
        <path d="M-32 -12 L-47 -15 M-33 -6 L-48 -6 M32 -12 L47 -15 M33 -6 L48 -6" stroke="#201d35" strokeWidth="2.2" strokeLinecap="round" />

        {/* Sparking bomb held by cat */}
        <g transform="translate(22 24)">
          <circle cx="0" cy="4" r="22" fill="#201d35" stroke="#11101d" strokeWidth="2.5" />
          <path d="M-9 -6 A12 12 0 0 1 2 -11" fill="none" stroke="#64748b" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="-6" y="-21" width="12" height="7" rx="2" fill="#475569" stroke="#11101d" strokeWidth="2" />
          {/* Fuse */}
          <path d="M0 -21 C4 -31 18 -30 22 -39" fill="none" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
          {/* Sparks */}
          <path
            d="M22 -39 L26 -49 L27 -41 L36 -43 L28 -36 L34 -28 L25 -33 L18 -27 L20 -35 L13 -39 Z"
            fill="#ffda50"
            stroke="#ef4444"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="23" cy="-37" r="3" fill="#ffffff" />
        </g>

        {/* Cat paws gripping bomb */}
        <ellipse cx="0" cy="28" rx="9" ry="7" fill="#fb923c" stroke="#201d35" strokeWidth="2.5" />
        <ellipse cx="42" cy="24" rx="9" ry="7" fill="#fb923c" stroke="#201d35" strokeWidth="2.5" />
      </g>

      {/* Floating sparkles */}
      <circle cx="48" cy="30" r="3" fill="#ffda50" />
      <circle cx="212" cy="28" r="2.5" fill="#ffda50" />
      <circle cx="234" cy="54" r="2" fill="#fda4af" />
    </svg>
  )
}
