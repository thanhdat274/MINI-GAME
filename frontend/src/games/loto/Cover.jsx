import React from 'react'

const cells = [[0, 7], [2, 23], [3, 38], [5, 54], [1, 12, 1], [2, 27, 1], [4, 45, 1], [5, 59, 1], [0, 9, 2], [1, 16, 2], [3, 31, 2], [4, 48, 2]]
export default function Cover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true">
    <path fill="#e8503f" d="M0 0H260V156H0Z"/>
    {Array.from({ length: 9 }, (_, i) => <path key={i} fill="#f26a4f" d={`M${i * 60 - 130} 0h30l70 156h-30Z`}/>)}
    <g stroke="#7c1f24" strokeWidth="2" fill="none"><path d="M0 10Q65 34 130 12T260 10"/></g>
    {[18, 52, 86, 120, 154, 188, 222].map((x, i) => <path key={x} fill={['#ffd54a', '#7be0c3', '#fff3d6'][i % 3]} d={`M${x} ${[17, 22, 20, 14, 10, 8, 9][i]}h20l-10 17Z`}/>)}
    <g transform="rotate(-6 100 98)">
      <rect x="21" y="53" width="158" height="92" rx="9" fill="#7c1f24" opacity=".45"/>
      <rect x="17" y="48" width="158" height="92" rx="9" fill="#fff6df" stroke="#3a1a2b" strokeWidth="4"/>
      <rect x="24" y="55" width="144" height="78" fill="#2c9c86"/>
      {cells.map(([c, n, r = 0]) => <g key={n}>
        <rect x={25 + c * 24} y={56 + r * 26} width="22" height="24" fill="#fff6df"/>
        <text x={36 + c * 24} y={73 + r * 26} textAnchor="middle" fontFamily="Arial" fontSize="14" fontWeight="900" fill="#3a1a2b">{n}</text>
        {r === 1 && <circle cx={36 + c * 24} cy="94" r="10" fill="#e8304a" opacity=".55"/>}
      </g>)}
    </g>
    <g stroke="#3a1a2b" strokeWidth="4">
      <circle cx="208" cy="64" r="28" fill="#ffd54a"/>
      <circle cx="229" cy="112" r="19" fill="#7be0c3"/>
      <circle cx="191" cy="122" r="17" fill="#fff6df"/>
    </g>
    <circle cx="208" cy="64" r="17" fill="#fffdf5"/>
    <g fontFamily="Arial" fontWeight="900" fill="#3a1a2b" textAnchor="middle">
      <text x="208" y="72" fontSize="22">45</text><text x="229" y="118" fontSize="15">8</text><text x="191" y="128" fontSize="15">21</text>
    </g>
  </svg>
}
