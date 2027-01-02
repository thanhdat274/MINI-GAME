import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#073754"/>
 {[100,75,51].map((r,i)=><circle key={r} cx="130" cy="79" r={r} fill={['#075478','#087e96','#11a5ab'][i]}/>)}
 <path d="M0 135L260 109V156H0" fill="#052d49"/>
 {[[-74,32,'#baddef'],[74,43,'#ff9968'],[0,9,'#ffdf59']].map(([x,y,c],i)=>
 <g key={x} transform={'translate('+(130+x)+' '+y+')'}>
 <path d="M-30 89H30V150H-30Z" fill={c}/>
 <path d="M-22 10L0 48L22 10" stroke="#f94d67" strokeWidth="16" fill="none"/>
 <circle cy="57" r="26" fill={c} stroke="#062d46" strokeWidth="4"/>
 <text y="68" fontSize="32" fontWeight="900" fill="#073754" textAnchor="middle">{[2,3,1][i]}</text>
 </g>)}
 <path stroke="#fff2b6" strokeWidth="5" d="M16 15l7 8M83 26l4 9M174 16l-6 9M233 33l9-6"/>
 </svg>
}
