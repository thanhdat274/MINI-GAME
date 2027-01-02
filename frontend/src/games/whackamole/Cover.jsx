import React from 'react'

export default function WhackAMoleCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="wmGrass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="100%" stopColor="#4ade80" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#wmGrass)" />
      {/* 3 holes */}
      <ellipse cx="64" cy="118" rx="34" ry="13" fill="#5c3a21" />
      <ellipse cx="132" cy="96" rx="38" ry="15" fill="#5c3a21" />
      <ellipse cx="200" cy="122" rx="34" ry="13" fill="#5c3a21" />
      {/* Normal mole on left */}
      <g transform="translate(64 106)">
        <path d="M-22 10 v-22 a22 22 0 0 1 44 0 v22 Z" fill="#8b5a2b" stroke="#4a2c11" strokeWidth="2.5" />
        <circle cx="-7" cy="-8" r="3" fill="#1e293b" />
        <circle cx="7" cy="-8" r="3" fill="#1e293b" />
        <ellipse cx="0" cy="-2" rx="5.5" ry="3.8" fill="#fca5a5" />
      </g>
      {/* Golden crowned mole in center */}
      <g transform="translate(132 82)">
        <path d="M-24 12 v-25 a24 24 0 0 1 48 0 v25 Z" fill="#facc15" stroke="#92400e" strokeWidth="2.8" />
        {/* Crown */}
        <path d="M-13 -28 L-9 -42 L0 -33 L9 -42 L13 -28 Z" fill="#f59e0b" stroke="#78350f" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="-8" cy="-10" r="3.2" fill="#1e293b" />
        <circle cx="8" cy="-10" r="3.2" fill="#1e293b" />
        <ellipse cx="0" cy="-3" rx="6" ry="4" fill="#fb7185" />
      </g>
      {/* Bomb on right */}
      <g transform="translate(200 108)">
        <circle cy="-6" r="18" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M4 -24 Q14 -32 18 -26" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="19" cy="-25" r="4" fill="#f97316" />
        <circle cx="19" cy="-25" r="2" fill="#fef08a" />
      </g>
      {/* Mallet swinging */}
      <g transform="translate(166 42) rotate(-28)">
        <rect x="0" y="-4" width="44" height="8" rx="4" fill="#b45309" stroke="#451a03" strokeWidth="2" />
        <rect x="-18" y="-14" width="24" height="28" rx="6" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.5" />
      </g>
    </svg>
  )
}
