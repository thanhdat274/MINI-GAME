import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="lm-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <filter id="lm-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#lm-bg)" />
      {/* Grid */}
      <g stroke="#334155" strokeWidth="1" opacity="0.55">
        {[50, 90, 130, 170, 210].map(x => <line key={x} x1={x} y1="18" x2={x} y2="138" />)}
        {[38, 78, 118].map(y => <line key={y} x1="30" y1={y} x2="230" y2={y} />)}
      </g>
      {/* Laser beam */}
      <polyline
        points="42,42 130,42 130,114 214,114"
        fill="none"
        stroke="#f43f5e"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.45"
        filter="url(#lm-glow)"
      />
      <polyline
        points="42,42 130,42 130,114 214,114"
        fill="none"
        stroke="#fda4af"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Source */}
      <rect x="28" y="28" width="28" height="28" rx="7" fill="#ef4444" stroke="#fff" strokeWidth="2" />
      <polygon points="48,37 58,42 48,47" fill="#fff" />
      {/* Mirrors */}
      <line x1="118" y1="30" x2="142" y2="54" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
      <line x1="118" y1="102" x2="142" y2="126" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
      {/* Target */}
      <circle cx="218" cy="114" r="14" fill="#10b981" stroke="#fff" strokeWidth="2" />
      <circle cx="218" cy="114" r="6" fill="#d1fae5" />
    </svg>
  )
}
