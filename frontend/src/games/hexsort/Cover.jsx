import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
    <rect width="260" height="156" rx="14" fill="#0f172a" />{[[70,92,"#ef4444",4],[130,58,"#3b82f6",6],[190,96,"#22c55e",3],[128,120,"#f59e0b",2]].map(([x,y,c,n]) => <g key={x+","+y}>{Array.from({ length: n }, (_, i) => <polygon key={i} points={[[0,-22],[27,-11],[27,11],[0,22],[-27,11],[-27,-11]].map(([a,b]) => (x+a)+","+(y+b-i*6)).join(" ")} fill={c} stroke="#0f172a" strokeWidth="2" />)}</g>)}
  </svg>
}
