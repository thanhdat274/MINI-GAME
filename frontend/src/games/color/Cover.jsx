import React from 'react'

const grid = ['..1111..', '.111331.', '11113311', '11111111', '22222222', '.445544.', '.445544.']
const colors = ['#ff6b6b', '#f4a93a', '#ffffff', '#ffd98a', '#7a4a2b']
export default function ColorCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true" style={{ backgroundColor: '#c9e8ff' }}>
    <path d="M0 120Q70 96 140 116T260 104V156H0z" fill="#9fd0f5"/>
    <g transform="translate(26 14)">
      <rect x="-7" y="-7" width="142" height="142" rx="12" fill="#fffdf6" stroke="#201d35" strokeWidth="4"/>
      {grid.flatMap((row, y) => [...row].map((c, x) => {
        const n = c === '.' ? 6 : +c, painted = c !== '.' && x + y * .6 < 6.2
        return <g key={x + '-' + y} transform={`translate(${x * 16} ${y * 16 + 8})`}>
          <rect width="16" height="16" fill={painted ? colors[n - 1] : '#fffdf6'} stroke="#d8cfbd"/>
          {!painted && <text x="8" y="12" textAnchor="middle" fontSize="10" fontWeight="700" fill="#8a8296">{n}</text>}
        </g>
      }))}
    </g>
    <g stroke="#201d35" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <g transform="translate(150 92) rotate(-42)">
        <path d="M0 0 20-9H92V9H20z" fill="#7444eb"/><path d="M20-9V9" /><path d="M0 0 20-9V9z" fill="#ff6b6b"/><path d="M92-9h12q5 9 0 18H92z" fill="#ffda50"/>
      </g>
      {['#ff6b6b', '#f4a93a', '#4cae4f'].map((c, i) => <g key={c} transform={`translate(${186 + i * 27} 130)`}>
        <circle r="12" fill={c}/><text y="5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#201d35" stroke="none">{i + 1}</text></g>)}
    </g>
  </svg>
}
