import React from 'react'

export default function PingPongCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="pp-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f2544" />
          <stop offset="100%" stopColor="#193b6b" />
        </linearGradient>
        <linearGradient id="pp-table" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e6bd6" />
          <stop offset="100%" stopColor="#11469c" />
        </linearGradient>
        <linearGradient id="pp-trail" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#ff9f2e" stopOpacity="0" />
          <stop offset="100%" stopColor="#ff7a18" stopOpacity="0.9" />
        </linearGradient>
        <radialGradient id="pp-ball-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd166" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#ff7a18" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ff7a18" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Arena backdrop */}
      <rect width="260" height="156" fill="url(#pp-bg)" />
      <circle cx="204" cy="36" r="56" fill="#38bdf8" opacity="0.12" />
      <circle cx="52" cy="128" r="48" fill="#fb7185" opacity="0.12" />

      {/* Table shadow & slab */}
      <polygon points="36,36 224,36 248,144 12,144" fill="#09162b" opacity="0.55" />
      <polygon points="38,28 222,28 244,136 16,136" fill="url(#pp-table)" stroke="#ffffff" strokeWidth="3.5" strokeLinejoin="round" />
      {/* Table front edge */}
      <polygon points="16,136 244,136 244,145 16,145" fill="#0c2f6e" />
      {/* Center line */}
      <line x1="130" y1="29" x2="130" y2="135" stroke="#ffffff" strokeWidth="2" opacity="0.85" />

      {/* Net */}
      <g>
        <rect x="24" y="69" width="212" height="14" fill="#0b1b36" opacity="0.55" />
        <line x1="24" y1="69" x2="236" y2="69" stroke="#ffffff" strokeWidth="3" />
        <line x1="24" y1="83" x2="236" y2="83" stroke="#93c5fd" strokeWidth="1.5" opacity="0.7" />
        {Array.from({ length: 16 }, (_, i) => (
          <line
            key={i}
            x1={32 + i * 13}
            y1="70"
            x2={32 + i * 13}
            y2="83"
            stroke="#dbeafe"
            strokeWidth="1"
            opacity="0.45"
          />
        ))}
        <rect x="20" y="66" width="6" height="20" rx="2" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
        <rect x="234" y="66" width="6" height="20" rx="2" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
      </g>

      {/* Black paddle (top right) */}
      <g transform="translate(188 46) rotate(32)">
        <rect x="-5" y="16" width="10" height="24" rx="4" fill="#d99b66" stroke="#1e293b" strokeWidth="2" />
        <ellipse cx="0" cy="0" rx="20" ry="22" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
        <ellipse cx="-4" cy="-5" rx="11" ry="13" fill="#334155" opacity="0.45" />
      </g>

      {/* Red paddle (bottom left) */}
      <g transform="translate(68 112) rotate(-32)">
        <rect x="-6" y="18" width="12" height="28" rx="4" fill="#e0a46d" stroke="#1e293b" strokeWidth="2" />
        <ellipse cx="0" cy="0" rx="23" ry="25" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.5" />
        <ellipse cx="-5" cy="-6" rx="12" ry="14" fill="#fca5a5" opacity="0.32" />
      </g>

      {/* Motion trail */}
      <path d="M84 96 Q132 54 166 56" fill="none" stroke="url(#pp-trail)" strokeWidth="10" strokeLinecap="round" />
      <path d="M98 86 Q136 58 164 56" fill="none" stroke="#fff7ed" strokeWidth="3" strokeLinecap="round" opacity="0.85" />

      {/* Glowing orange ball */}
      <circle cx="168" cy="56" r="22" fill="url(#pp-ball-glow)" />
      <circle cx="168" cy="56" r="9.5" fill="#ff8c1a" stroke="#fff7ed" strokeWidth="2" />
      <circle cx="165" cy="53" r="3" fill="#fffbeb" opacity="0.9" />
    </svg>
  )
}
