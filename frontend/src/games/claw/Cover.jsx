import React from 'react'
export default function ClawCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#f6859d"/>
 <rect x="13" y="7" width="234" height="142" rx="18" fill="#674479"/>
 <rect x="22" y="17" width="216" height="120" rx="12" fill="#88d6ee"/>
 <g stroke="#34244e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
 <path d="M131 2V31M122 31L92 50 102 80M141 31L171 50 161 80" fill="none" strokeWidth="7"/>
 <rect x="114" y="19" width="35" height="19" rx="6" fill="#ffd359"/>
 {['#ab94ff','#ffb4c9','#ffca62'].map((c,i)=><g key={i} transform={'translate('+[55,202,131][i]+' '+(i===2?86:122)+')'}>
 <circle cy="36" r="27" fill={c}/>
 {[-1,1].map(j=><circle key={j} cx={j*26} cy="-22" r="13" fill={c}/>)}
 <ellipse rx="38" ry="31" fill={c}/>
 <ellipse cy="8" rx="14" ry="10" fill="#fff3d4" stroke="none"/>
 <path d="M-16 -3V2M16 -3V2M-3 5H3L0 8Z"/>
 <path d="M-28 8H-22M22 8H28" stroke="#ef6884"/>
 </g>)}
 </g><path d="M0 138H260V156H0Z" fill="#b84470"/><rect x="94" y="142" width="73" height="9" fill="#ffce64" rx="4"/>
 </svg>
}
