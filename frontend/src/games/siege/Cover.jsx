import React from 'react'
export default function SiegeCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#6fbeee" d="M0 0h260v156H0z"/>
 <circle fill="#fff1ac" cx="187" cy="49" r="34"/>
 <path fill="#6289aa" d="M0 89l71-47 46 58 42-45 68 37 33-17v75H0"/>
 <path fill="#4d9557" d="M0 91q55-41 130 19 84-43 130-9v55H0"/>
 <path fill="#91c94d" d="M0 116q104-20 160 9l100-15v46H0"/>
 <g stroke="#352c46" strokeWidth="3" strokeLinejoin="round">
 {[175,201,227].map((x,i)=><g key={x} transform={'translate('+x+' '+(i===1?0:17)+')'}>
 <path fill="#ffdc95" d="M-13 52h26v64h-26z"/>
 <path fill="#df4256" d="M-17 54L0 23l17 31z"/>
 <path fill="#352c46" d="M-3 73V62q3-5 6 0v11z"/>
 </g>)}
 <path fill="#d63c4b" d="M201 25V4l24 7-24 6"/>
 <path stroke="#583328" strokeWidth="11" d="M22 117h78M34 114l22-36 31 36M27 57l59 43"/>
 <path fill="#ce7b3a" d="M15 54h33q-16 30-33 0z"/>
 {[34,84].map(x=><circle key={x} cx={x} cy="120" r="14" fill="#ba693b" strokeWidth="6"/>)}
 <path fill="#f67e28" d="M65 34L122 9l-9 24-39 9 15-11z"/>
 <circle cx="124" cy="22" r="14" fill="#4c536b"/>
 <circle cx="129" cy="17" r="4" fill="white" stroke="none"/>
 </g></svg>
}
