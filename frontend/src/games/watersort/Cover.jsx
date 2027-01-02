import React from 'react'

export default function WaterSortCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true" style={{ backgroundColor: '#efe7ff' }}>
      <defs>
        <linearGradient id="ws-cov-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5efff"/>
          <stop offset="100%" stopColor="#d9ecff"/>
        </linearGradient>
        <linearGradient id="ws-cov-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65"/>
          <stop offset="28%" stopColor="#ffffff" stopOpacity="0.12"/>
          <stop offset="78%" stopColor="#ffffff" stopOpacity="0.04"/>
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.45"/>
        </linearGradient>
        <clipPath id="ws-cov-t1">
          <rect x="28" y="42" width="32" height="90" rx="14"/>
        </clipPath>
        <clipPath id="ws-cov-t2">
          <rect x="-15" y="-44" width="30" height="84" rx="13"/>
        </clipPath>
        <clipPath id="ws-cov-t3">
          <rect x="136" y="42" width="32" height="90" rx="14"/>
        </clipPath>
        <clipPath id="ws-cov-t4">
          <rect x="196" y="42" width="32" height="90" rx="14"/>
        </clipPath>
      </defs>

      <rect width="260" height="156" fill="url(#ws-cov-bg)"/>

      {/* Subtle lab shelf shadow */}
      <ellipse cx="44" cy="137" rx="22" ry="5" fill="#201d35" opacity="0.14"/>
      <ellipse cx="152" cy="137" rx="22" ry="5" fill="#201d35" opacity="0.14"/>
      <ellipse cx="212" cy="137" rx="22" ry="5" fill="#201d35" opacity="0.14"/>

      {/* Tube 1: layered rainbow */}
      <g>
        <rect x="28" y="42" width="32" height="90" rx="14" fill="#ffffff" fillOpacity="0.55"/>
        <g clipPath="url(#ws-cov-t1)">
          <rect x="28" y="110" width="32" height="24" fill="#ef4444"/>
          <rect x="28" y="90" width="32" height="20" fill="#facc15"/>
          <rect x="28" y="70" width="32" height="20" fill="#a855f7"/>
          <rect x="28" y="54" width="32" height="16" fill="#06b6d4"/>
          <rect x="28" y="54" width="32" height="4" fill="#67e8f9" opacity="0.7"/>
        </g>
        <rect x="28" y="42" width="32" height="90" rx="14" fill="url(#ws-cov-glass)" stroke="#201d35" strokeWidth="3"/>
        <rect x="24" y="38" width="40" height="7" rx="3.5" fill="#ffffff" stroke="#201d35" strokeWidth="2.8"/>
        <path d="M35 52v66" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.6"/>
      </g>

      {/* Pouring liquid stream from Tube 2 into Tube 3 */}
      <path
        d="M119 42 Q144 43 150 74 L154 74 Q149 38 119 36 Z"
        fill="#3b82f6"
      />
      <path
        d="M122 39 Q142 41 150 68"
        fill="none"
        stroke="#93c5fd"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
      />
      <circle cx="145" cy="70" r="2.6" fill="#3b82f6"/>
      <circle cx="158" cy="68" r="2" fill="#93c5fd"/>

      {/* Tube 2: tilted and pouring */}
      <g transform="translate(96 58) rotate(52)">
        <rect x="-15" y="-44" width="30" height="84" rx="13" fill="#ffffff" fillOpacity="0.6"/>
        <g clipPath="url(#ws-cov-t2)">
          <rect x="-15" y="8" width="30" height="36" fill="#f97316"/>
          <rect x="-15" y="-18" width="30" height="26" fill="#3b82f6"/>
          <rect x="-15" y="-18" width="30" height="4" fill="#93c5fd" opacity="0.75"/>
        </g>
        <rect x="-15" y="-44" width="30" height="84" rx="13" fill="url(#ws-cov-glass)" stroke="#201d35" strokeWidth="3"/>
        <rect x="-19" y="-48" width="38" height="7" rx="3.5" fill="#ffffff" stroke="#201d35" strokeWidth="2.8"/>
        <path d="M-8 -34v58" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.6"/>
      </g>

      {/* Tube 3: receiving blue liquid */}
      <g>
        <rect x="136" y="42" width="32" height="90" rx="14" fill="#ffffff" fillOpacity="0.55"/>
        <g clipPath="url(#ws-cov-t3)">
          <rect x="136" y="102" width="32" height="32" fill="#22c55e"/>
          <rect x="136" y="72" width="32" height="30" fill="#3b82f6"/>
          <ellipse cx="152" cy="72" rx="16" ry="3.5" fill="#93c5fd"/>
        </g>
        <rect x="136" y="42" width="32" height="90" rx="14" fill="url(#ws-cov-glass)" stroke="#201d35" strokeWidth="3"/>
        <rect x="132" y="38" width="40" height="7" rx="3.5" fill="#ffffff" stroke="#201d35" strokeWidth="2.8"/>
        <path d="M143 52v66" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.6"/>
      </g>

      {/* Tube 4: completed vibrant pink tube with sparkle */}
      <g>
        <rect x="196" y="42" width="32" height="90" rx="14" fill="#ffffff" fillOpacity="0.55"/>
        <g clipPath="url(#ws-cov-t4)">
          <rect x="196" y="54" width="32" height="80" fill="#ec4899"/>
          <rect x="196" y="54" width="32" height="5" fill="#f9a8d4" opacity="0.8"/>
        </g>
        <rect x="196" y="42" width="32" height="90" rx="14" fill="url(#ws-cov-glass)" stroke="#201d35" strokeWidth="3"/>
        <rect x="192" y="38" width="40" height="7" rx="3.5" fill="#ffffff" stroke="#201d35" strokeWidth="2.8"/>
        <path d="M203 52v66" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.6"/>
        {/* Sparkle above completed tube */}
        <path d="M212 15l2.4 6.6 6.6 2.4-6.6 2.4-2.4 6.6-2.4-6.6-6.6-2.4 6.6-2.4z" fill="#ffda50" stroke="#201d35" strokeWidth="1.6" strokeLinejoin="round"/>
      </g>

      {/* Decorative bubbles */}
      <circle cx="176" cy="24" r="3.5" fill="#c9baff" opacity="0.9"/>
      <circle cx="24" cy="26" r="4" fill="#ffda50" opacity="0.85"/>
    </svg>
  )
}
