import React from 'react'

export default function CurlingCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="clIce" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8f6ff" />
          <stop offset="100%" stopColor="#cde9fb" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#clIce)" />
      {/* Ice rink lanes */}
      <line x1="36" y1="0" x2="36" y2="156" stroke="#93c5fd" strokeWidth="2" />
      <line x1="224" y1="0" x2="224" y2="156" stroke="#93c5fd" strokeWidth="2" />
      <line x1="130" y1="0" x2="130" y2="156" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="5 5" />
      {/* House (target rings) */}
      <circle cx="130" cy="68" r="52" fill="#2563eb" opacity="0.88" />
      <circle cx="130" cy="68" r="36" fill="#f8fafc" />
      <circle cx="130" cy="68" r="21" fill="#dc2626" opacity="0.9" />
      <circle cx="130" cy="68" r="8" fill="#f8fafc" />
      {/* Red stone near button */}
      <g transform="translate(119 64)">
        <circle r="13" fill="#475569" stroke="#1e293b" strokeWidth="2" />
        <circle r="9" fill="#ef4444" />
        <rect x="-2.5" y="-6" width="5" height="9" rx="2.5" fill="#fecaca" />
      </g>
      {/* Yellow stone inside house */}
      <g transform="translate(154 82)">
        <circle r="13" fill="#475569" stroke="#1e293b" strokeWidth="2" />
        <circle r="9" fill="#facc15" />
        <rect x="-2.5" y="-6" width="5" height="9" rx="2.5" fill="#fef08a" />
      </g>
      {/* Sliding red stone with motion lines */}
      <path d="M98 148 L112 128" stroke="#ef4444" strokeWidth="3" strokeDasharray="4 4" strokeLinecap="round" />
      <g transform="translate(115 123)">
        <circle r="13" fill="#475569" stroke="#1e293b" strokeWidth="2" />
        <circle r="9" fill="#ef4444" />
        <rect x="-2.5" y="-6" width="5" height="9" rx="2.5" fill="#fecaca" />
      </g>
    </svg>
  )
}
