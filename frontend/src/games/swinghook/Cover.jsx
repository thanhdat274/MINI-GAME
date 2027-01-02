import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="sh-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#sh-sky)" />
      {/* Distant mountains */}
      <path d="M0 156 L0 120 Q55 82 115 122 T260 112 L260 156 Z" fill="#0284c7" opacity="0.35" />
      {/* Anchor points */}
      <circle cx="65" cy="34" r="7" fill="#f8fafc" stroke="#1e293b" strokeWidth="3" />
      <circle cx="155" cy="28" r="8" fill="#fbbf24" stroke="#92400e" strokeWidth="3" />
      <circle cx="230" cy="42" r="7" fill="#f8fafc" stroke="#1e293b" strokeWidth="3" />
      {/* Swing rope */}
      <line x1="155" y1="28" x2="118" y2="108" stroke="#1e293b" strokeWidth="3" strokeDasharray="none" />
      {/* Motion arc */}
      <path d="M62 92 Q115 135 178 96" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="5 5" opacity="0.8" />
      {/* Star */}
      <polygon
        points="190,72 194,81 204,82 196,88 198,98 190,93 182,98 184,88 176,82 186,81"
        fill="#facc15"
        stroke="#a16207"
        strokeWidth="1.5"
      />
      {/* Swinging character */}
      <circle cx="118" cy="108" r="14" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.5" />
      <circle cx="123" cy="104" r="3" fill="#ffffff" />
      <circle cx="124" cy="104" r="1.4" fill="#0f172a" />
      <path d="M104 106 Q92 100 84 108" fill="none" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
