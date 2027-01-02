import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#5533ba"/>
 <circle cx="130" cy="119" r="115" fill="#704bdb"/>
 <circle cx="130" cy="119" r="87" fill="#8c68f2"/>
 <g stroke="#281854" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
 {[0,1].map(i=><g key={i} transform={i?'translate(260 0) scale(-1 1)':undefined}>
 <path d="M25 67Q15 36 50 22Q86 9 104 36Q121 67 92 80L95 98L72 85Q34 91 25 67" fill="#fff9ec"/>
 <path d="M65 71L46 52C32 32 59 25 65 42C73 24 98 34 84 52Z" fill="#ff597b"/>
 <path d="M16 165Q12 105 59 101Q108 95 112 165" fill={i?'#ff97bb':'#53e5d6'}/>
 <path d="M56 130v4m32-4v4m-22 2q6 10 12 0" fill="none"/>
 <path d="M28 94l-9-9m-3 20-10-1" stroke="#ffda66"/>
 </g>)}
 <path d="M137 9l-27 46h17l-6 28 31-45h-19Z" fill="#ffdb42"/>
 <path d="M117 100q13-11 26 0m-33-10q20-16 40 0" stroke="white" fill="none"/>
 </g></svg>
}
