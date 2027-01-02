import React from 'react'

export default function AsteroidsCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <rect width="260" height="156" fill="#090d1a" />
      {/* Stars */}
      <g fill="#e2e8f0" opacity="0.85">
        <circle cx="24" cy="22" r="1.4" />
        <circle cx="62" cy="40" r="1" />
        <circle cx="110" cy="18" r="1.6" />
        <circle cx="172" cy="26" r="1.2" />
        <circle cx="236" cy="22" r="1.5" />
        <circle cx="38" cy="128" r="1.3" />
        <circle cx="144" cy="138" r="1.1" />
        <circle cx="222" cy="124" r="1.6" />
      </g>
      {/* Asteroids */}
      <polygon
        points="182,36 206,28 226,44 220,70 194,76 172,60"
        fill="#1e293b"
        stroke="#94a3b8"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <polygon
        points="42,68 62,62 72,78 60,96 38,90"
        fill="#1e293b"
        stroke="#94a3b8"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <polygon
        points="178,108 194,102 204,116 190,128 174,122"
        fill="#1e293b"
        stroke="#94a3b8"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Laser shots */}
      <line x1="126" y1="74" x2="144" y2="65" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
      <line x1="154" y1="60" x2="168" y2="53" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
      {/* Spaceship */}
      <g transform="translate(104 86) rotate(-26)">
        <polygon points="-14,-4 -24,0 -14,4" fill="#f97316" />
        <polygon
          points="18,0 -14,-11 -8,0 -14,11"
          fill="#0f172a"
          stroke="#f8fafc"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  )
}
