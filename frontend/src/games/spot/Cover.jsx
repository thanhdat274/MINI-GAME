import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#19365b"/>
 {[5,133].map((x,i)=><g key={x} transform={'translate('+x+' 5)'}>
 <rect width="122" height="146" rx="9" fill="#83e0ff"/>
 <circle cx="29" cy="27" r="17" fill={i?'#ff9162':'#ffda4e'}/>
 <path d="M0 100Q52 52 122 87V137Q122 146 113 146H9Q0 146 0 137" fill="#80cc61"/>
 <rect x="32" y="76" width="62" height="42" fill="#fff4bc"/>
 <path d="M21 79 63 42 105 79" fill="#e64855"/>
 <rect x="45" y="91" width="16" height="27" rx="4" fill="#995430"/>
 {!i&&<circle cx="77" cy="96" r="9" fill="#188fc5"/>}
 </g>)}
 <path d="M169 65 134 98" stroke="#23203a" strokeWidth="16" strokeLinecap="round"/>
 <circle cx="165" cy="32" r="26" fill="none" stroke="white" strokeWidth="7"/>
 <circle cx="165" cy="32" r="30" fill="none" stroke="#23203a" strokeWidth="5"/>
 </svg>
}
