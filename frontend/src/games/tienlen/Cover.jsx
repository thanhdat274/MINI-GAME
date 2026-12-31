import React from 'react'
const cards = [['10', '♠'], ['J', '♣'], ['Q', '♦'], ['K', '♠'], ['2', '♥']]
export default function TienLenCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true" style={{ backgroundColor: '#e2c078' }}>
    {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M0 ${i * 12 + 6}H260`} stroke="#c99f52" strokeWidth="2"/>)}
    <path d="M22 0V156M238 0V156" stroke="#b3322c" strokeWidth="12"/><path d="M36 0V156M224 0V156" stroke="#23694f" strokeWidth="5"/>
    {cards.map(([rank, suit], i) => <g key={i} transform={`translate(130 232) rotate(${(i - 2) * 17}) translate(0 ${i === 4 ? -156 : -144})`}>
      <rect x="-30" y="-42" width="60" height="88" rx="8" fill="#fffdf6" stroke="#201d35" strokeWidth="3.500"/>
      <text x="-24" y="-19" fontSize="21" fontWeight="900" fill={i === 2 || i === 4 ? '#c4232e' : '#201d35'}>{rank}</text>
      <text textAnchor="middle" x="3" y="24" fontSize="38" fill={i === 2 || i === 4 ? '#c4232e' : '#201d35'}>{suit + '\uFE0E'}</text>
    </g>)}
  </svg>
}
