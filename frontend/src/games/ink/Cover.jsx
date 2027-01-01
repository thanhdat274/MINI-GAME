import React from 'react'
export default function InkCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#19204c"/>
 {['#009aff','#ff4e22'].map((c,i)=><g key={c} transform={i?'translate(260 0) scale(-1 1)':''}>
 <path fill={c} d="M0 0H115L94 35L130 15L105 66L75 100L139 128L104 130L126 156H0Z"/>
 <path fill="#fff" opacity=".26" d="M0 45L94 72L0 15M0 144L100 99L0 119"/>
 <g transform="translate(51 74) rotate(-15)" stroke="#101339" strokeWidth="4">
 <rect x="-22" y="18" width="50" height="65" rx="20" fill={c}/>
 <rect x="-33" y="-37" width="72" height="67" rx="27" fill={c}/>
 <rect x="-13" y="-18" width="55" height="31" rx="14" fill="#15183d"/>
 <path stroke="white" strokeWidth="7" strokeLinecap="round" d="M10 -7v8M29 -7v8"/>
 <path stroke="white" d="M-19 -17Q-17 -28 0 -29"/>
 <rect x="18" y="30" width="50" height="22" rx="6" fill="#ffde45"/>
 <rect x="52" y="26" width="12" height="31" rx="4" fill={c}/>
 <circle cx="18" cy="48" r="12" fill="#fff"/>
 </g>
 {[0,1,2,3].map(j=><circle key={j} cx={93+j*8} cy={15+j*17} r={3+j} fill={i?'#06baff':'#ff6633'}/>)}
 </g>)}
 <path d="M139 42L111 85H128L119 115L151 69H134Z" fill="#fff761" stroke="#fff" strokeWidth="3"/>
 </svg>
}
