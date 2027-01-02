import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
    <rect width="260" height="156" rx="14" fill="#14532d" />{[["C",40,62],["H",84,62],["Ơ",128,62],["I",172,62],["V",128,18],["U",128,106]].map(([c,x,y]) => <g key={c}><rect x={x} y={y} width="40" height="40" rx="7" fill="#f1ddb0" /><text x={x+20} y={y+29} textAnchor="middle" fontSize="24" fontWeight="700" fill="#1f2937">{c}</text></g>)}
  </svg>
}
