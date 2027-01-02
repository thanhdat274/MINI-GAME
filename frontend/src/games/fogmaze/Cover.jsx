import React from 'react'

export default function FogMazeCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <radialGradient id="fm-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe57f" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#ffca28" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#141320" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="260" height="156" fill="#141320" />
      {/* Subtle dark maze walls */}
      <g fill="#26233d">
        <rect x="18" y="16" width="224" height="12" rx="3" />
        <rect x="18" y="128" width="224" height="12" rx="3" />
        <rect x="18" y="16" width="12" height="124" rx="3" />
        <rect x="230" y="16" width="12" height="124" rx="3" />
        <rect x="64" y="28" width="12" height="58" rx="3" />
        <rect x="112" y="64" width="12" height="64" rx="3" />
        <rect x="164" y="28" width="12" height="68" rx="3" />
        <rect x="64" y="76" width="56" height="12" rx="3" />
      </g>
      {/* Flashlight beam */}
      <circle cx="118" cy="74" r="64" fill="url(#fm-glow)" />
      {/* Player */}
      <circle cx="118" cy="74" r="11" fill="#7444eb" stroke="#fff" strokeWidth="2.5" />
      <circle cx="115" cy="72" r="2" fill="#fff" />
      <circle cx="121" cy="72" r="2" fill="#fff" />
      {/* Key */}
      <text x="150" y="56" textAnchor="middle" fontSize="20">🔑</text>
      {/* Exit */}
      <text x="206" y="114" textAnchor="middle" fontSize="20">🚪</text>
    </svg>
  )
}
