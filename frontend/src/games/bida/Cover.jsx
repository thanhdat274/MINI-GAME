import React from 'react'

export default function BidaCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true" style={{ backgroundColor: '#1e6b4a' }}>
      <rect x="10" y="10" width="240" height="136" rx="16" fill="#6b3b1e" stroke="#201d35" strokeWidth="4" />
      <rect x="22" y="22" width="216" height="112" rx="8" fill="#188652" stroke="#105c38" strokeWidth="3" />
      {/* Pocket holes */}
      <g fill="#111">
        <circle cx="26" cy="26" r="10" />
        <circle cx="130" cy="22" r="9" />
        <circle cx="234" cy="26" r="10" />
        <circle cx="26" cy="130" r="10" />
        <circle cx="130" cy="134" r="9" />
        <circle cx="234" cy="130" r="10" />
      </g>
      {/* Aim line */}
      <line x1="76" y1="90" x2="148" y2="66" stroke="#fff" strokeWidth="2" strokeDasharray="5 5" opacity="0.65" />
      {/* Cue stick */}
      <g transform="rotate(-18 76 90)">
        <rect x="12" y="86.5" width="48" height="7" rx="3" fill="#e6c38d" stroke="#201d35" strokeWidth="2" />
        <rect x="-10" y="86" width="24" height="8" rx="3" fill="#5b3420" stroke="#201d35" strokeWidth="2" />
      </g>
      {/* Cue ball */}
      <circle cx="76" cy="90" r="13" fill="#f8f9fa" stroke="#201d35" strokeWidth="3" />
      {/* 8-ball */}
      <g transform="translate(154 64)">
        <circle r="20" fill="#18181b" stroke="#201d35" strokeWidth="3" />
        <circle cx="-6" cy="-7" r="5" fill="#fff" opacity="0.22" />
        <circle r="9" fill="#fff" />
        <text y="5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#18181b">8</text>
      </g>
      {/* Colored balls */}
      <circle cx="198" cy="52" r="11" fill="#f5c518" stroke="#201d35" strokeWidth="2.5" />
      <circle cx="204" cy="84" r="11" fill="#dc2626" stroke="#201d35" strokeWidth="2.5" />
      <circle cx="182" cy="100" r="11" fill="#1e5fd6" stroke="#201d35" strokeWidth="2.5" />
    </svg>
  )
}
