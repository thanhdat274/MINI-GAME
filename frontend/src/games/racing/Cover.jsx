import React from 'react'
export default function RaceCover({paint='#ff4767'}){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
  <rect width="260" height="156" fill="#473682"/>
  <circle cx="164" cy="63" r="55" fill="#ffbd61"/>
  <path d="M0 19H27V70H48V43H68V75H179V53H196V12H224V47H260V156H0Z" fill="#182849"/>
  <path d="M95 77H171L260 124V156H0V126Z" fill="#60547e"/>
  <path stroke="#7ff9ff" strokeWidth="5" d="M8 145 93 88M259 142 179 87M16 32V66M210 19V53"/>
  <g transform="rotate(-7 130 87)" stroke="#181733" strokeWidth="4" strokeLinejoin="round">
   <rect x="68" y="94" width="29" height="44" rx="8" fill="#20203a"/>
   <rect x="176" y="94" width="29" height="44" rx="8" fill="#20203a"/>
   <path d="M86 75 103 43Q130 34 173 44L193 77 211 91V123H61V96Z" fill={paint}/>
   <path d="M99 75 111 50Q139 44 166 50L180 75Z" fill="#253760"/>
   <path d="M123 51 108 72H128L145 48Z" fill="#8eeaff" stroke="none"/>
   <path d="M133 78H149L155 114H128Z" fill="#fff" stroke="none"/>
   <path d="M68 95 109 91 115 105 71 108ZM203 95 167 91 161 105 202 108Z" fill="#fff09f"/>
   <path d="M85 124 103 111H171L191 124Z" fill="#151a38"/>
  </g>
 </svg>
}
