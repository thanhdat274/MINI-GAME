import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
    <rect width="260" height="156" rx="14" fill="#c7d2fe" />{[[40,60],[84,105],[128,42],[172,84]].map(([x,h]) => <g key={x}><rect x={x} y={140-h} width="34" height={h} fill="#4f46e5" />{Array.from({ length: Math.floor(h/18) }, (_, i) => <rect key={i} x={x+7} y={148-h+i*17} width="20" height="7" fill="#fde68a" />)}</g>)}
    <text x="20" y="128" textAnchor="middle" fontSize="24" fontWeight="700" fill="#1e1b4b">2</text><text x="236" y="128" textAnchor="middle" fontSize="24" fontWeight="700" fill="#1e1b4b">3</text>
  </svg>
}
