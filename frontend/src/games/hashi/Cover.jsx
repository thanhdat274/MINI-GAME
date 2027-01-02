import React from 'react'

export default function HashiCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <rect width="260" height="156" fill="#bfe9f7" />
      <path d="M0 116Q65 104 130 116T260 112V156H0Z" fill="#9bd9ee" />
      {/* Bridges */}
      <g stroke="#8c5a32" strokeWidth="4" strokeLinecap="round">
        {/* Double bridge top */}
        <line x1="68" y1="40" x2="188" y2="40" />
        <line x1="68" y1="48" x2="188" y2="48" />
        {/* Single bridge left */}
        <line x1="68" y1="44" x2="68" y2="114" />
        {/* Double bridge right */}
        <line x1="184" y1="44" x2="184" y2="114" />
        <line x1="192" y1="44" x2="192" y2="114" />
        {/* Single bridge bottom */}
        <line x1="68" y1="114" x2="188" y2="114" />
      </g>
      {/* Islands */}
      {[
        { x: 68, y: 44, n: 3, ok: true },
        { x: 188, y: 44, n: 4, ok: true },
        { x: 68, y: 114, n: 2, ok: true },
        { x: 188, y: 114, n: 3, ok: false },
      ].map((isl, i) => (
        <g key={i}>
          <circle cx={isl.x} cy={isl.y} r="19" fill={isl.ok ? '#d8f7ea' : '#fffdf5'} stroke="#201d35" strokeWidth="2.5" />
          <text x={isl.x} y={isl.y + 6} textAnchor="middle" fontSize="18" fontWeight="800" fill="#201d35">{isl.n}</text>
        </g>
      ))}
    </svg>
  )
}
