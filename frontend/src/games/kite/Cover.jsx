import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="ktSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#38bdf8"/>
        <stop offset="68%" stopColor="#bae6fd"/>
        <stop offset="100%" stopColor="#fef3c7"/>
      </linearGradient>
      <linearGradient id="ktField" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#84cc16"/>
        <stop offset="100%" stopColor="#3f6212"/>
      </linearGradient>
    </defs>
    <rect width="260" height="156" fill="url(#ktSky)"/>
    {/* Mặt trời & mây */}
    <circle cx="218" cy="34" r="18" fill="#fde047" opacity="0.95"/>
    <g fill="#ffffff" opacity="0.9">
      <ellipse cx="52" cy="36" rx="22" ry="10"/>
      <ellipse cx="68" cy="32" rx="16" ry="9"/>
      <ellipse cx="182" cy="54" rx="20" ry="8"/>
    </g>
    {/* Luồng gió */}
    <path d="M24 72 Q62 62 94 74" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.7"/>
    <path d="M168 92 Q204 82 238 90" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.65"/>
    {/* Cánh đồng làng quê */}
    <path d="M0 116 Q70 102 140 114 T260 110 L260 156 L0 156 Z" fill="url(#ktField)"/>
    <path d="M0 132 Q90 120 170 134 T260 128 L260 156 L0 156 Z" fill="#4d7c0f" opacity="0.7"/>
    {/* Dây diều */}
    <path d="M46 144 Q98 112 132 62" fill="none" stroke="#475569" strokeWidth="1.6" strokeDasharray="3 2"/>
    {/* Đuôi diều bay */}
    <path d="M126 70 Q106 86 92 80 T64 96" fill="none" stroke="#f97316" strokeWidth="3" strokeLinecap="round"/>
    <circle cx="104" cy="82" r="3.5" fill="#facc15"/>
    <circle cx="82" cy="86" r="3.5" fill="#ef4444"/>
    <circle cx="64" cy="96" r="3.5" fill="#22c55e"/>
    {/* Cánh diều hình thoi */}
    <g transform="translate(136 56) rotate(-18)">
      <polygon points="0,-28 22,0 0,28 -22,0" fill="#ef4444" stroke="#991b1b" strokeWidth="1.5"/>
      <polygon points="0,-28 22,0 0,0" fill="#facc15"/>
      <polygon points="0,28 -22,0 0,0" fill="#38bdf8"/>
      <line x1="0" y1="-28" x2="0" y2="28" stroke="#7f1d1d" strokeWidth="1.2"/>
      <line x1="-22" y1="0" x2="22" y2="0" stroke="#7f1d1d" strokeWidth="1.2"/>
    </g>
    {/* Sao gió */}
    <polygon points="196,30 199,37 206,37 200,41 202,48 196,44 190,48 192,41 186,37 193,37" fill="#facc15" stroke="#ca8a04" strokeWidth="1"/>
  </svg>
}
