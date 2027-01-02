import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#063860"/>
 <path d="M0 0H260V21Q210 8 134 28T0 24Z" fill="#106e96"/>
 <path d="M38 0H93L18 129H0V73ZM127 0h23L71 144H42Z" fill="#62d6da" opacity=".16"/>
 <g fill="none" stroke="#6ecddf" strokeWidth="3">
 <circle cx="22" cy="90" r="6"/><circle cx="35" cy="59" r="4"/><circle cx="219" cy="34" r="7"/><circle cx="238" cy="19" r="3"/>
 </g>
 <g stroke="#102c50" strokeWidth="4" strokeLinejoin="round" transform="rotate(-9 130 82)">
 <path fill="#fe7253" d="M65 68L34 50V106L65 87Z"/>
 <path fill="#45c2cf" d="M115 53V21H146V33H128V53Z"/>
 <rect x="94" y="42" width="67" height="32" rx="11" fill="#fa9236"/>
 <rect x="48" y="56" width="178" height="67" rx="34" fill="#ffcb3c"/>
 <path d="M60 112Q85 133 197 122L210 112Z" fill="#f59530"/>
 {[89,137,185].map(x=><g key={x}><circle cx={x} cy="86" r="18" fill="#f8f6dd"/><circle cx={x} cy="86" r="12" fill="#31c0e2"/><path d={'M'+(x-6)+' 86l6-6'} stroke="#fff"/></g>)}
 </g>
 <path d="M270 110Q236 104 218 129T156 129M257 144Q217 122 199 101" stroke="#ff747a" strokeWidth="14" fill="none" strokeLinecap="round"/>
 <path d="M180 9l-15 33h32Z" fill="#ff5356" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
 <path d="M181 20v10m0 4v3" stroke="#fff" strokeWidth="4"/>
 </svg>
}
