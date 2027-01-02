import React from 'react'

export default function DoodleJumpCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="djSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#63c5f7" />
          <stop offset="100%" stopColor="#dff5ff" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#djSky)" />
      {/* Background clouds */}
      <g fill="#ffffff" opacity="0.82">
        <circle cx="42" cy="34" r="14" />
        <circle cx="56" cy="30" r="18" />
        <circle cx="72" cy="35" r="13" />
        <circle cx="204" cy="46" r="15" />
        <circle cx="220" cy="42" r="19" />
        <circle cx="236" cy="47" r="13" />
      </g>
      {/* Platforms */}
      <rect x="28" y="124" width="56" height="11" rx="5.5" fill="#46b95a" stroke="#1e6b30" strokeWidth="2.5" />
      <rect x="158" y="114" width="56" height="11" rx="5.5" fill="#3a9be8" stroke="#1a5c94" strokeWidth="2.5" />
      <rect x="94" y="88" width="58" height="11" rx="5.5" fill="#46b95a" stroke="#1e6b30" strokeWidth="2.5" />
      {/* Spring on middle platform */}
      <path d="M118 88 l8 -4 -8 -4 8 -4" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="114" y="72" width="16" height="4" rx="2" fill="#f97316" />
      {/* Fragile platform */}
      <rect x="174" y="64" width="52" height="10" rx="5" fill="#d98c4a" stroke="#7c471b" strokeWidth="2.5" />
      <path d="M196 64 l4 5 -3 5" fill="none" stroke="#7c471b" strokeWidth="2" />
      {/* Motion trail */}
      <path d="M124 72 Q126 56 128 46" fill="none" stroke="#ffffff" strokeWidth="3" strokeDasharray="4 4" strokeLinecap="round" />
      {/* Cute jumper character */}
      <g transform="translate(128 44)">
        <ellipse cx="0" cy="6" rx="15" ry="17" fill="#ffd43b" stroke="#7c4d00" strokeWidth="3" />
        <ellipse cx="-5" cy="1" rx="3" ry="3.8" fill="#1e293b" />
        <ellipse cx="5" cy="1" rx="3" ry="3.8" fill="#1e293b" />
        <circle cx="-4" cy="-0.5" r="1.1" fill="#ffffff" />
        <circle cx="6" cy="-0.5" r="1.1" fill="#ffffff" />
        <path d="M-4 8 Q0 12 4 8" fill="none" stroke="#7c4d00" strokeWidth="2.2" strokeLinecap="round" />
        {/* Little cape / scarf */}
        <path d="M-13 10 Q-22 14 -19 20 Q-12 18 -9 14 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.8" />
        {/* Feet */}
        <ellipse cx="-6" cy="23" rx="4.5" ry="3" fill="#f97316" stroke="#7c4d00" strokeWidth="2" />
        <ellipse cx="6" cy="23" rx="4.5" ry="3" fill="#f97316" stroke="#7c4d00" strokeWidth="2" />
      </g>
    </svg>
  )
}
