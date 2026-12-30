import React from 'react'

const ink = '#201d35'
const spots = [['W', 0, 0], ['B', 1, 0], ['B', 1, 1], ['W', 2, 1], ['B', 0, 2], ['W', 1, 2], ['W', 3, 2], ['B', 3, 1]]
// Quân dày hai màu: mặt trên một màu, thành quân lộ màu mặt dưới.
const Disc = ({ piece, x, y, r = 15 }) => {
  const [top, side] = piece === 'B' ? ['#2b2742', '#fffdf6'] : ['#fffdf6', '#2b2742']
  return <g stroke={ink} strokeWidth="2.4">
    <circle cx={x} cy={y + 4} r={r} fill={side}/><circle cx={x} cy={y} r={r} fill={top}/>
    <path d={`M${x - r * 0.6} ${y - r * 0.25}a${r * 0.65} ${r * 0.65} 0 0 1 ${r * 0.5}-${r * 0.4}`} fill="none" stroke={piece === 'B' ? '#fff' : '#d8d2ea'} strokeWidth="2.6" strokeLinecap="round"/>
  </g>
}
export default function ReversiCover() {
  return <svg viewBox="0 0 260 156" role="img" aria-label="Bàn cờ lật với quân đen và quân trắng, một quân đang lật">
    <rect width="260" height="156" fill="#ff9f7a"/>
    <path d="M0 118 60 156H0zM200 0h60v64z" fill="#ff875f"/>
    <g fill="#fff4c3"><path d="M34 26l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M226 98l2.600 7 7 2.600-7 2.600-2.600 7-2.600-7-7-2.600 7-2.600z"/></g>
    <g transform="translate(48 9)">
      <rect y="5" width="164" height="138" rx="17" fill={ink}/><rect width="164" height="138" rx="17" fill="#ffda50" stroke={ink} strokeWidth="3"/>
      <rect x="10" y="9" width="144" height="118" rx="8" fill="#2fae7d" stroke={ink} strokeWidth="2.6"/>
      <path d="M46 9v118M82 9v118M118 9v118M10 48h144M10 88h144" stroke="#17694a" strokeWidth="2.4"/>
      {spots.map(([piece, x, y]) => <Disc key={x + '-' + y} piece={piece} x={28 + x * 36} y={27 + y * 39.500}/>)}
    </g>
    <g transform="rotate(-24 184 40)" stroke={ink} strokeWidth="2.6">
      <ellipse cx="184" cy="44" rx="25" ry="12" fill="#fffdf6"/><ellipse cx="184" cy="37" rx="25" ry="12" fill="#2b2742"/>
      <path d="M166 34q9-6 19-6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"/>
    </g>
    <path d="M214 60q12-9 9-25m0 0-6 7m6-7 7 6" fill="none" stroke={ink} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
}
