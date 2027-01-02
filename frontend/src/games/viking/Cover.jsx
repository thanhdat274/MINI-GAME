import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
    <rect width="260" height="156" rx="14" fill="#e7c99a" /><path d="M52 0V156M104 0V156M156 0V156M208 0V156M0 52H260M0 104H260" stroke="#7c5a2e" strokeWidth="2" />
    {[[78,26],[182,26],[26,78],[234,78],[78,130],[182,130]].map(([x,y]) => <circle key={x+","+y} cx={x} cy={y} r="18" fill="#1f2937" />)}
    {[[130,26],[78,78],[182,78],[130,130]].map(([x,y]) => <circle key={x+","+y} cx={x} cy={y} r="18" fill="#fff" />)}<text x="130" y="94" textAnchor="middle" fontSize="44">👑</text>
  </svg>
}
