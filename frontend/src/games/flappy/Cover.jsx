import React from 'react'

export default function FlappyCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="flSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4cc3f7" />
          <stop offset="100%" stopColor="#d8f5ff" />
        </linearGradient>
        <linearGradient id="flPipe" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2ea843" />
          <stop offset="35%" stopColor="#6be06e" />
          <stop offset="100%" stopColor="#1e7d32" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#flSky)" />
      {/* Clouds */}
      <g fill="#ffffff" opacity="0.82">
        <circle cx="42" cy="34" r="13" />
        <circle cx="56" cy="30" r="17" />
        <circle cx="71" cy="35" r="12" />
        <circle cx="195" cy="28" r="12" />
        <circle cx="210" cy="25" r="16" />
        <circle cx="225" cy="30" r="11" />
      </g>
      {/* Pipes */}
      <g stroke="#14532d" strokeWidth="2.5">
        {/* Pipe pair 1 */}
        <rect x="132" y="-4" width="32" height="50" fill="url(#flPipe)" />
        <rect x="128" y="42" width="40" height="12" rx="3" fill="url(#flPipe)" />
        <rect x="132" y="102" width="32" height="40" fill="url(#flPipe)" />
        <rect x="128" y="96" width="40" height="12" rx="3" fill="url(#flPipe)" />
        {/* Pipe pair 2 */}
        <rect x="206" y="-4" width="32" height="34" fill="url(#flPipe)" />
        <rect x="202" y="26" width="40" height="12" rx="3" fill="url(#flPipe)" />
        <rect x="206" y="84" width="32" height="58" fill="url(#flPipe)" />
        <rect x="202" y="78" width="40" height="12" rx="3" fill="url(#flPipe)" />
      </g>
      {/* Ground */}
      <rect x="0" y="134" width="260" height="22" fill="#e6c77a" />
      <rect x="0" y="132" width="260" height="8" fill="#52c445" stroke="#166534" strokeWidth="2" />
      {/* Bird */}
      <g transform="translate(76 74) rotate(-14)">
        <ellipse cx="0" cy="0" rx="16" ry="13" fill="#facc15" stroke="#854d0e" strokeWidth="2.5" />
        <ellipse cx="-3" cy="3" rx="8" ry="5.5" fill="#fef08a" stroke="#854d0e" strokeWidth="2" />
        <circle cx="6" cy="-4" r="4.5" fill="#ffffff" stroke="#1e293b" strokeWidth="1.8" />
        <circle cx="7.5" cy="-4" r="2" fill="#0f172a" />
        <polygon points="14,-2 24,2 14,6" fill="#f97316" stroke="#9a3412" strokeWidth="2" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
