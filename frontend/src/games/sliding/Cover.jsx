import React from 'react'

export default function Cover() {
  const tiles = [
    ['1', '#38bdf8'], ['2', '#22d3ee'], ['3', '#34d399'], ['4', '#4ade80'],
    ['5', '#60a5fa'], ['6', '#818cf8'], ['7', '#a78bfa'], ['8', '#c084fc'],
    ['9', '#f472b6'], ['10', '#fb7185'], ['11', '#fb923c'], ['12', '#fbbf24'],
    ['13', '#facc15'], ['14', '#a3e635'], ['15', '#2dd4bf'], ['', 'none'],
  ]
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="slBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b"/>
          <stop offset="100%" stopColor="#312e81"/>
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#slBg)"/>
      <rect x="64" y="12" width="132" height="132" rx="12" fill="#0f172a" fillOpacity="0.55" stroke="#ffffff" strokeOpacity="0.16"/>
      {tiles.map(([num, color], i) => {
        const r = Math.floor(i / 4)
        const c = i % 4
        const x = 70 + c * 31
        const y = 18 + r * 31
        if (!num) {
          return (
            <rect key={i} x={x} y={y} width="27" height="27" rx="6" fill="none" stroke="#94a3b8" strokeDasharray="4 3" strokeOpacity="0.5"/>
          )
        }
        return (
          <g key={i}>
            <rect x={x} y={y} width="27" height="27" rx="6" fill={color}/>
            <text x={x + 13.5} y={y + 18} textAnchor="middle" fontSize="13" fontWeight="800" fill="#0f172a">{num}</text>
          </g>
        )
      })}
    </svg>
  )
}
