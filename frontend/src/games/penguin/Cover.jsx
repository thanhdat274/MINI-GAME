import React from 'react'
export function Bird({color='#ff5548'}){
 return <g stroke="#102746" strokeWidth="1.4" strokeLinejoin="round">
  <ellipse cy="13" rx="16" ry="4" stroke="none" fill="#1469a750"/>
  <path fill="#ffae28" d="M-6 7Q-22 14-10 16L0 13 10 16Q22 14 6 7Z"/>
  <path fill="#183359" d="M-10-4Q-28 7-19 9L-8 5M10-4Q28 7 19 9L8 5"/>
  <path fill="#183359" d="M-13 2Q-14-14-2-15L-4-19 2-16 6-18 5-14Q14-12 13 3C13 18-14 18-13 2Z"/>
  <path fill="#fff" stroke="none" d="M0-7C-10-17-15 6-6 11Q0 14 6 11C15 6 10-17 0-7Z"/>
  <path fill={color} d="M8 2 19 10 13 13 5 6M-12 0Q0 5 12 0L13 5Q0 10-13 5Z"/>
  <path fill="#ffb52e" stroke="#d16a20" strokeWidth=".6" d="M-4-2 0-4 4-2 0 1Z"/>
  {[-1,1].map(i=><g key={i} stroke="none"><ellipse cx={i*5} cy="-5" rx="1.6" ry="2.3" fill="#0a2140"/><circle cx={i*5+.5} cy="-6" r=".65" fill="white"/><ellipse cx={i*8} cy="-1" rx="2" ry="1" fill="#ffafa9"/></g>)}
 </g>
}
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#52d4ef" d="M0 0H260V156H0Z"/>
 <circle cx="181" cy="46" r="35" fill="#fff6c9"/>
 <path fill="#ddfcff" d="M0 68 38 27 80 64 111 43 155 78 224 28 260 66V105H0Z"/>
 <path fill="#1595c6" d="M0 73H260V156H0Z"/>
 <path fill="#62d6ef" stroke="white" strokeWidth="3" d="M10 112 56 84 217 82 251 109 232 134 142 151 53 142Z"/>
 <path fill="#d7faff" d="M10 112 56 84 217 82 251 109 209 128 100 137Z"/>
 <g transform="translate(78 80) rotate(18) scale(2.6)"><Bird/></g>
 <g transform="translate(193 81) rotate(-26) scale(2.2)"><Bird color="#8961ed"/></g>
 <path fill="#ffe051" stroke="#fff" strokeWidth="2" d="M129 92 112 62 134 73 141 44 148 73 169 61 154 93Z"/>
 </svg>
}
