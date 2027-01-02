import React from 'react'

export default function DaCauCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="dac-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b6cb8" />
          <stop offset="65%" stopColor="#58b8e8" />
          <stop offset="100%" stopColor="#f8e3a1" />
        </linearGradient>
        <linearGradient id="dac-court" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e28743" />
          <stop offset="100%" stopColor="#b85426" />
        </linearGradient>
        <linearGradient id="dac-trail" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffda50" stopOpacity="0" />
          <stop offset="55%" stopColor="#ffda50" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#fff6c2" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {/* Sky & warm Vietnamese courtyard sun */}
      <rect width="260" height="156" fill="url(#dac-sky)" />
      <circle cx="216" cy="34" r="22" fill="#ffe478" opacity="0.9" />
      <circle cx="216" cy="34" r="31" fill="#ffe478" opacity="0.24" />

      {/* Distant courtyard roof & trees */}
      <path d="M0 98 L36 82 L84 96 L84 112 L0 112 Z" fill="#9b3d2b" opacity="0.55" />
      <circle cx="226" cy="92" r="22" fill="#2d7a4d" opacity="0.55" />
      <circle cx="246" cy="98" r="18" fill="#1f633d" opacity="0.65" />

      {/* Courtyard floor & court lines */}
      <path d="M0 108 H260 V156 H0 Z" fill="url(#dac-court)" />
      <path d="M16 156 L58 108 H202 L244 156" fill="#d97538" stroke="#fff6de" strokeWidth="2.4" opacity="0.85" />
      <line x1="130" y1="108" x2="130" y2="156" stroke="#fff6de" strokeWidth="2" strokeDasharray="5 4" opacity="0.7" />

      {/* Courtyard net */}
      <g>
        <rect x="127" y="70" width="6" height="60" rx="2" fill="#1f2937" />
        <rect x="124" y="70" width="12" height="5" rx="2" fill="#fffdf6" stroke="#1f2937" strokeWidth="1.5" />
        <path
          d="M128 78 h4 M128 85 h4 M128 92 h4 M128 99 h4 M128 106 h4 M128 113 h4"
          stroke="#fffdf6"
          strokeWidth="1.4"
          opacity="0.85"
        />
      </g>

      {/* Kicking motion arc trail */}
      <path
        d="M52 126 Q98 42 174 52"
        fill="none"
        stroke="url(#dac-trail)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M64 128 Q106 54 172 58"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeDasharray="6 6"
        strokeLinecap="round"
        opacity="0.8"
      />

      {/* Dynamic kicking sneaker / leg burst on left */}
      <g transform="translate(52 116) rotate(-26)">
        <path d="M-26 6 L4 -2 L14 6 L-18 16 Z" fill="#1e293b" stroke="#fffdf6" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-2 -4 L18 -8 Q26 -6 24 3 L12 8 L-4 4 Z" fill="#e11d48" stroke="#1e293b" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-2 5 L22 4" stroke="#ffda50" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* Impact star */}
      <path
        d="M78 100 l4 -8 l3 8 l9 -2 l-7 6 l5 7 l-8 -3 l-4 8 l-2 -9 l-9 -1 l8 -5 Z"
        fill="#ffda50"
        stroke="#201d35"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Iconic Vietnamese feathered shuttlecock (Quả cầu đá) */}
      <g transform="translate(182 54) rotate(24)">
        {/* 4 colorful feathers fanning upward-left */}
        <path d="M0 -8 C-14 -24 -26 -42 -16 -52 C-8 -44 -2 -26 2 -8 Z" fill="#ef4444" stroke="#201d35" strokeWidth="2" strokeLinejoin="round" />
        <path d="M0 -8 C-6 -28 -8 -48 4 -54 C10 -44 8 -26 3 -8 Z" fill="#ffda50" stroke="#201d35" strokeWidth="2" strokeLinejoin="round" />
        <path d="M2 -8 C8 -26 18 -46 28 -44 C26 -32 14 -20 4 -7 Z" fill="#10b981" stroke="#201d35" strokeWidth="2" strokeLinejoin="round" />
        <path d="M3 -6 C16 -18 32 -28 38 -20 C30 -10 16 -6 5 -4 Z" fill="#3b82f6" stroke="#201d35" strokeWidth="2" strokeLinejoin="round" />

        {/* Plastic feather stem collar */}
        <rect x="-5" y="-11" width="12" height="7" rx="2" fill="#f8fafc" stroke="#201d35" strokeWidth="1.8" />

        {/* Stacked rubber & brass washer base (đế cầu) */}
        <ellipse cx="1" cy="2" rx="13" ry="5.5" fill="#1e293b" stroke="#201d35" strokeWidth="2" />
        <ellipse cx="1" cy="-1.5" rx="12" ry="4.5" fill="#f59e0b" stroke="#201d35" strokeWidth="1.8" />
        <ellipse cx="1" cy="-4.5" rx="10" ry="3.6" fill="#334155" stroke="#201d35" strokeWidth="1.6" />
      </g>

      {/* Golden bonus ring accent */}
      <ellipse cx="114" cy="40" rx="15" ry="15" fill="none" stroke="#ffda50" strokeWidth="3.5" opacity="0.9" />
      <ellipse cx="114" cy="40" rx="11" ry="11" fill="none" stroke="#fff7cc" strokeWidth="1.5" strokeDasharray="4 3" />
    </svg>
  )
}
