import React from 'react'

export default function CrossyCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      {/* Grass top */}
      <rect x="0" y="0" width="260" height="34" fill="#65a30d" />
      {/* River */}
      <rect x="0" y="34" width="260" height="38" fill="#0ea5e9" />
      <rect x="20" y="42" width="64" height="20" rx="8" fill="#92400e" stroke="#451a03" strokeWidth="2" />
      <rect x="148" y="42" width="76" height="20" rx="8" fill="#92400e" stroke="#451a03" strokeWidth="2" />
      {/* Road */}
      <rect x="0" y="72" width="260" height="46" fill="#334155" />
      <line x1="0" y1="95" x2="260" y2="95" stroke="#fde047" strokeWidth="2.5" strokeDasharray="12 10" />
      {/* Cars */}
      <g>
        <rect x="30" y="77" width="42" height="16" rx="4" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.8" />
        <rect x="52" y="79" width="12" height="12" rx="2" fill="#bae6fd" />
        <rect x="176" y="98" width="54" height="16" rx="4" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="1.8" />
        <rect x="182" y="100" width="12" height="12" rx="2" fill="#bae6fd" />
      </g>
      {/* Grass bottom */}
      <rect x="0" y="118" width="260" height="38" fill="#84cc16" />
      {/* Trees */}
      <g>
        <circle cx="32" cy="134" r="12" fill="#15803d" />
        <circle cx="228" cy="134" r="13" fill="#15803d" />
        <circle cx="218" cy="16" r="11" fill="#166534" />
      </g>
      {/* Coin */}
      <circle cx="130" cy="52" r="7" fill="#facc15" stroke="#a16207" strokeWidth="2" />
      {/* Cute Duck */}
      <g transform="translate(130 132)">
        <ellipse cx="0" cy="2" rx="13" ry="11" fill="#fde047" stroke="#854d0e" strokeWidth="2" />
        <circle cx="0" cy="-7" r="9" fill="#fef08a" stroke="#854d0e" strokeWidth="2" />
        <circle cx="-3.5" cy="-9" r="1.8" fill="#0f172a" />
        <circle cx="3.5" cy="-9" r="1.8" fill="#0f172a" />
        <ellipse cx="0" cy="-4.5" rx="4.5" ry="2.5" fill="#f97316" />
      </g>
    </svg>
  )
}
