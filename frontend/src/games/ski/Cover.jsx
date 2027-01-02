import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* Dốc tuyết */}
      <rect width="260" height="156" fill="#e0f2fe" />
      <path d="M0 110 Q130 90 260 120 L260 156 L0 156 Z" fill="#bae6fd" />

      {/* Vệt trượt tuyết */}
      <path d="M126 12 Q108 42 128 74" fill="none" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" />
      <path d="M134 12 Q116 42 136 74" fill="none" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" />

      {/* Cổng cờ đỏ */}
      <line x1="88" y1="88" x2="88" y2="112" stroke="#1e293b" strokeWidth="2.5" />
      <polygon points="88,88 104,94 88,100" fill="#ef4444" />
      <line x1="172" y1="88" x2="172" y2="112" stroke="#1e293b" strokeWidth="2.5" />
      <polygon points="172,88 188,94 172,100" fill="#ef4444" />
      <line x1="90" y1="110" x2="170" y2="110" stroke="#ef4444" strokeWidth="2" strokeDasharray="5 5" opacity="0.65" />

      {/* Cây thông hai bên */}
      {[
        [40, 48],
        [218, 56],
        [52, 128],
        [210, 134],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <polygon points="0,-24 -16,6 16,6" fill="#15803d" />
          <polygon points="0,-14 -19,14 19,14" fill="#166534" />
          <rect x="-3" y="14" width="6" height="8" fill="#78350f" />
        </g>
      ))}

      {/* Người trượt tuyết */}
      <g transform="translate(132 72) rotate(10)">
        <line x1="-6" y1="-10" x2="-6" y2="14" stroke="#1d4ed8" strokeWidth="3" strokeLinecap="round" />
        <line x1="6" y1="-10" x2="6" y2="14" stroke="#1d4ed8" strokeWidth="3" strokeLinecap="round" />
        <circle cx="0" cy="-2" r="8" fill="#f97316" stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="0" cy="-8" r="5" fill="#fde68a" stroke="#0f172a" strokeWidth="1.2" />
      </g>
    </svg>
  )
}
