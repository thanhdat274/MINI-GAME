import React from 'react'

const pin = 'M0 0c-5 0-8-4-7-11 0-7 4-9 4-15S-7-36-7-43c0-5 3-8 7-8s7 3 7 8c0 7-4 11-4 17s4 8 4 15c1 7-2 11-7 11z'
export default function BowlingCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true" style={{ backgroundColor: '#3a2f78' }}>
    <path d="M0 0h260v34H0z" fill="#d5307c"/><path d="M0 34h260v5H0z" fill="#ffda50"/>
    <path d="M92 62h76l70 94H22z" fill="#e9b877"/>
    <path d="M111 62L70 156M130 62v94M149 62l41 94" stroke="#c98f4c" strokeWidth="2"/>
    <path d="M92 62L22 156M168 62l70 94" stroke="#201d35" strokeWidth="4"/>
    <g fill="#fffdf6" stroke="#201d35" strokeWidth="3" strokeLinejoin="round">
      {[[92, 70], [118, 70], [144, 70], [170, 70], [105, 78], [131, 78], [157, 78], [118, 87], [144, 87], [131, 97]].map(([x, y]) => <g key={x + '-' + y} transform={`translate(${x} ${y})`}>
        <path d={pin}/><path d="M-4-29h8" stroke="#e0325c" strokeWidth="4"/></g>)}
    </g>
    <ellipse cx="84" cy="145" rx="29" ry="6" fill="#201d3555"/>
    <circle cx="80" cy="118" r="29" fill="#2f7bff" stroke="#201d35" strokeWidth="4"/>
    <path d="M58 113q9-20 28-18" fill="none" stroke="#a9ccff" strokeWidth="5" strokeLinecap="round"/>
    <g fill="#201d35"><circle cx="86" cy="107" r="4"/><circle cx="97" cy="111" r="4"/><circle cx="88" cy="121" r="4.500"/></g>
  </svg>
}
