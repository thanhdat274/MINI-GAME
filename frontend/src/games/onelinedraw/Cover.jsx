import React from 'react'

export default function Cover() {
  const nodes = [
    [130, 30], [72, 74], [188, 74], [72, 130], [188, 130],
  ]
  const doneEdges = [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 2]]
  const restEdges = [[1, 4], [2, 3]]
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="oldBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f172a"/>
          <stop offset="100%" stopColor="#1e3a5f"/>
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#oldBg)"/>
      {restEdges.map(([u, v], i) => (
        <line
          key={`r-${i}`}
          x1={nodes[u][0]} y1={nodes[u][1]}
          x2={nodes[v][0]} y2={nodes[v][1]}
          stroke="#64748b" strokeWidth="5" strokeLinecap="round" strokeDasharray="6 6" opacity="0.65"
        />
      ))}
      {doneEdges.map(([u, v], i) => (
        <line
          key={`d-${i}`}
          x1={nodes[u][0]} y1={nodes[u][1]}
          x2={nodes[v][0]} y2={nodes[v][1]}
          stroke="#38bdf8" strokeWidth="6" strokeLinecap="round"
        />
      ))}
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={i === 2 ? 11 : 8} fill={i === 2 ? '#facc15' : '#0f172a'} stroke="#38bdf8" strokeWidth="3.5"/>
          {i === 2 && <circle cx={x} cy={y} r="16" fill="none" stroke="#facc15" strokeWidth="2" opacity="0.5"/>}
        </g>
      ))}
    </svg>
  )
}
