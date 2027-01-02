import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="fd-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#fd-bg)" />
      {/* Top spikes warning */}
      <path d="M0 0 L13 12 L26 0 L39 12 L52 0 L65 12 L78 0 L91 12 L104 0 L117 12 L130 0 L143 12 L156 0 L169 12 L182 0 L195 12 L208 0 L221 12 L234 0 L247 12 L260 0 Z" fill="#ef4444" />
      {/* Platforms with gaps */}
      <rect x="0" y="42" width="110" height="12" rx="4" fill="#38bdf8" />
      <rect x="165" y="42" width="95" height="12" rx="4" fill="#38bdf8" />

      <rect x="0" y="88" width="58" height="12" rx="4" fill="#34d399" />
      <rect x="115" y="88" width="145" height="12" rx="4" fill="#34d399" />

      <rect x="0" y="132" width="155" height="12" rx="4" fill="#fbbf24" />
      <rect x="210" y="132" width="50" height="12" rx="4" fill="#fbbf24" />

      {/* Falling trail */}
      <path d="M138 28 L138 56 Q138 72 95 74" fill="none" stroke="#f8fafc" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.7" />
      {/* Ball */}
      <circle cx="88" cy="75" r="12" fill="#f97316" stroke="#fff7ed" strokeWidth="2.5" />
      <circle cx="84" cy="71" r="3" fill="#ffedd5" />
      {/* Star */}
      <polygon
        points="182,112 185,119 193,120 187,125 189,132 182,128 175,132 177,125 171,120 179,119"
        fill="#facc15"
      />
    </svg>
  )
}
