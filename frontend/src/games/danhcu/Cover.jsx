import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <rect width="260" height="156" fill="#65a30d" />
      {/* Village dirt ring */}
      <circle cx="130" cy="78" r="64" fill="#d6b382" stroke="#92400e" strokeWidth="4" strokeDasharray="8 5" />
      <circle cx="130" cy="78" r="46" fill="none" stroke="#b45309" strokeWidth="1.5" opacity="0.45" />
      {/* Motion rings */}
      <circle cx="102" cy="84" r="24" fill="none" stroke="#2563eb" strokeWidth="2" strokeDasharray="6 6" opacity="0.65" />
      <circle cx="158" cy="70" r="24" fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="6 6" opacity="0.65" />
      {/* Sparks */}
      <path d="M130 62 L134 74 L144 77 L133 81 L130 92 L126 81 L116 77 L126 74 Z" fill="#facc15" />
      {/* Player wooden top */}
      <circle cx="102" cy="84" r="16" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2.5" />
      <circle cx="102" cy="84" r="9" fill="#93c5fd" />
      <circle cx="102" cy="84" r="3.5" fill="#78350f" />
      {/* Enemy wooden top */}
      <circle cx="158" cy="70" r="16" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.5" />
      <circle cx="158" cy="70" r="9" fill="#fca5a5" />
      <circle cx="158" cy="70" r="3.5" fill="#78350f" />
    </svg>
  )
}
