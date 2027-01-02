import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
    <rect width="260" height="156" rx="14" fill="#1f2937" /><g fill="#f8fafc">{Array.from({ length: 15 }, (_, i) => <rect key={i} x={55 + i % 5 * 31} y={32 + Math.floor(i / 5) * 31} width="28" height="28" rx="4" />)}</g>
    <g fill="#fde68a"><rect x="55" y="63" width="152" height="28" /><rect x="117" y="32" width="28" height="90" /></g><circle cx="131" cy="77" r="11" fill="#f59e0b" stroke="#7c2d12" strokeWidth="3" /><rect x="86" y="32" width="28" height="28" rx="4" fill="#0f172a" /><text x="100" y="53" textAnchor="middle" fontSize="19" fontWeight="700" fill="#4ade80">1</text>
  </svg>
}
