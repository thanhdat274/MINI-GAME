import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
    <rect width="260" height="156" rx="14" fill="#1f2a44" /><g fill="#33415f">{Array.from({ length: 18 }, (_, i) => <rect key={i} x={34 + i % 6 * 33} y={28 + Math.floor(i / 6) * 34} width="29" height="30" rx="6" />)}</g>
    <text x="80" y="112" fontSize="48" textAnchor="middle">🙈</text><text x="182" y="80" fontSize="48" textAnchor="middle">🐐</text>
  </svg>
}
