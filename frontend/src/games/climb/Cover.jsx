import React from 'react'
export default function ClimbCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#75cbe4"/>
 <circle cx="175" cy="47" r="39" fill="#ffeb99"/>
 <path fill="#6c94b9" d="M0 112L65 20 118 90 157 10 260 135V156H0Z"/>
 <path fill="#effeff" d="M38 58L65 20 96 61 66 46 55 57 51 49ZM129 67L157 10 198 60 161 45 148 56 146 44Z"/>
 <path fill="#384b68" d="M0 125H103L80 156H0ZM154 85H260V156H187Z"/>
 <path stroke="#88cc68" strokeWidth="10" d="M0 125H103M154 85H260"/>
 <path d="M74 91Q132 143 184 48" fill="none" stroke="#422845" strokeWidth="8"/>
 <path d="M74 91Q132 143 184 48" fill="none" stroke="#ffe252" strokeWidth="4"/>
 {[0,1].map(i=><g key={i} transform={'translate('+(73+111*i)+' '+(87-40*i)+')'} stroke="#14203e" strokeWidth="4" strokeLinejoin="round">
 <path d="M-14 29L-7 7H8L16 29M-22 9L0 -5 22 7" fill="none" strokeWidth="10" strokeLinecap="round"/>
 <rect x="-14" y="-7" width="28" height="24" rx="8" fill={i?'#ff9341':'#268ad6'}/>
 <circle cy="-20" r="17" fill="#ffcd95"/>
 <path d="M-20 -21Q-17 -48 3 -42Q19 -39 21 -21Z" fill={i?'#ffac30':'#42bded'}/>
 <rect x="-13" y="-18" width="26" height="7" rx="3" fill="#194872"/>
 </g>)}</svg>
}
