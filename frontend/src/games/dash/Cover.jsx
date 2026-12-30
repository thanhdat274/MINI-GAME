import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#70d4ff" d="M0 0H260V156H0Z"/>
 <g fill="#fff">{[0,27,55,212,233,260].map((x,i)=><circle key={x} cx={x} cy={83+i%3*11} r="34"/>)}</g>
 <path fill="#7450cd" d="M0 156 96 47H164L260 156Z"/>
 <path fill="#ffc72a" d="M90 49V17H170V49H162V28H98V49Z"/>
 <path stroke="white" strokeWidth="5" strokeDasharray="12 7" d="M65 156 115 48M195 156 145 48"/>
 <g transform="rotate(12 130 70)" fill="#ff2665"><rect x="53" y="65" width="160" height="10"/><rect x="34" y="53" width="38" height="34" rx="8"/><rect x="198" y="53" width="38" height="34" rx="8"/></g>
 <g transform="translate(123 88) rotate(-16)" stroke="#352352" strokeWidth="3">
 <path d="M-10 23-30 38M10 20 25 44M-19 0-43-18M18 2 43-17" strokeWidth="16" strokeLinecap="round"/>
 <ellipse cy="7" rx="22" ry="26" fill="#ff6387"/>
 <g fill="#ff6387"><circle cx="-18" cy="-39" r="10"/><circle cx="18" cy="-39" r="10"/><rect x="-29" y="-42" width="58" height="49" rx="22"/></g>
 <rect x="-21" y="-30" width="42" height="28" rx="14" fill="#fff7e5"/>
 <path d="M-8-19v6M8-19v6" strokeWidth="5" strokeLinecap="round"/>
 <path d="M-15 7H14" stroke="#ffd431" strokeWidth="6"/>
 </g></svg>
}
