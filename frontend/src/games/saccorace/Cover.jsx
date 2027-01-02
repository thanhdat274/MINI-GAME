import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
    <rect width="260" height="156" rx="14" fill="#8fd17f" /><path d="M0 104H260" stroke="#fff" strokeWidth="3" strokeDasharray="10 8" />
    {[[72, 82, "#e11d48"], [170, 66, "#2563eb"]].map(([x, y, c]) => <g key={x} transform={`translate(${x} ${y})`}><path d="M-24 -6H24L30 50Q0 62 -30 50Z" fill="#c9a26b" stroke="#7c5a2e" strokeWidth="3" /><circle cy="-24" r="18" fill="#f8d2a8" /><path d="M-20 -28Q0 -56 20 -28Z" fill={c} /></g>)}
  </svg>
}
