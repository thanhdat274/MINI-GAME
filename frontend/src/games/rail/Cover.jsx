import React from 'react'
export default function RailCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#81dcf4"/><circle cx="201" cy="31" r="23" fill="#ffed9e"/>
 <path d="M0 91L60 13l48 53 47-42 47 55 36-28 22 30v75H0" fill="#459893"/>
 <path d="M36 44l24-31 27 30-22-7-11 9-6-8M136 41l19-17 17 20-17-7" fill="white"/>
 <path d="M0 90Q81 49 260 94v62H0" fill="#94d854"/>
 <path d="M0 151L260 86" stroke="#694739" strokeWidth="28" strokeDasharray="5 6"/>
 <g transform="rotate(-14 130 102)" stroke="#142f49" strokeWidth="4" strokeLinejoin="round">
 <path d="M-10 93H280M-10 111H280" stroke="#475566"/>
 <rect x="24" y="33" width="130" height="67" rx="14" fill="#fc5143"/>
 <path d="M25 75h129" stroke="#ffea95" strokeWidth="10"/>
 {[36,73,110].map(x=><rect key={x} x={x} y="44" width="29" height="21" rx="5" fill="#c4f2ff"/>)}
 <rect x="147" y="33" width="57" height="67" rx="15" fill="#ffb627"/>
 <rect x="154" y="44" width="43" height="26" rx="7" fill="#264961"/>
 {[46,120,169].map(x=><circle key={x} cx={x} cy="99" r="10" fill="#51627b"/>)}
 {[161,189].map(x=><circle key={x} cx={x} cy="84" r="6" fill="white"/>)}
 </g><path d="M231 110v-55" stroke="#24405a" strokeWidth="6"/><rect x="219" y="35" width="24" height="44" rx="9" fill="#183450"/><circle cx="231" cy="48" r="7" fill="#fa5454"/><circle cx="231" cy="66" r="7" fill="#47fca6"/>
 </svg>
}
