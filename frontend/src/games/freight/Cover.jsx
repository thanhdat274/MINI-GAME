import React from 'react'

export function Truck(){
 return <g stroke="#523b36" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
 <ellipse cy="16" rx="36" ry="5" fill="#223442" opacity=".25" stroke="none"/>
 <rect x="-36" y="-21" width="44" height="31" rx="5" fill="#eda644"/>
 <rect x="-36" y="-25" width="44" height="29" rx="4" fill="#ffdc76"/>
 <path d="M-30 -19H2M-30 -13H2M-30 -7H2" stroke="#e6a440" strokeWidth="3"/>
 <circle cx="-14" cy="-10" r="10" fill="#fff6d9" stroke="none"/>
 <path d="M-22 -10H-9M-14 -15L-8 -10L-14 -5" stroke="#e66331" strokeWidth="3.6" fill="none"/>
 <path fill="#f65e39" d="M7 9V-16Q7 -21 12 -21H23Q28 -21 32 -6L37 -3V10H7Z"/>
 <path fill="#8ce6f4" d="M13 -16H24L28 -6H13Z"/>
 <path d="M16 -13H21" stroke="#fff"/>
 <path d="M13 -1H17M-35 8H34" strokeWidth="3"/>
 <rect x="31" y="1" width="6" height="5" rx="2" fill="#fff69a" stroke="none"/>
 {[-23,23].map(x=><g key={x} transform={'translate('+x+' 10)'}><circle r="8.5" fill="#333c50"/><circle r="4.5" fill="#f7ebd1" stroke="#8393a0"/></g>)}
 </g>
}
export function Pine({x,y,s=1}){
 return <g transform={'translate('+x+' '+y+') scale('+s+')'}>
 <ellipse rx="14" ry="5" fill="#417951" opacity=".35"/>
 <path d="M-3 1V-17H3V1Z" fill="#976039"/>
 <path d="M0 -42L-12 -21H-8L-16 -9Q0 -2 16 -9L8 -21H12Z" fill="#2d9167"/>
 <path d="M0 -42L-12 -21L0 -23L8 -21Z" fill="#6ac452"/>
 </g>
}
export default function FreightCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#85dcf7"/>
 <circle cx="207" cy="33" r="23" fill="#ffe98c"/>
 <path d="M0 77L55 17L102 61L148 26L219 88L260 59V156H0Z" fill="#59ac96"/>
 <path d="M33 41L55 17L79 40L59 33L53 41L50 32Z" fill="#fffce6"/>
 <path d="M0 62Q65 55 120 81T260 61V156H0Z" fill="#a4dc61"/>
 <Pine x={21} y={89} s={1.25}/><Pine x={238} y={92} s={1.55}/>
 <path d="M-10 138L270 93" stroke="#ffe09a" strokeWidth="58"/>
 <path d="M-10 138L270 93" stroke="#6b7281" strokeWidth="48"/>
 <path d="M-10 138L270 93" stroke="#fff1b8" strokeWidth="3" strokeDasharray="14 10"/>
 <g transform="translate(136 78) rotate(-9) scale(2.27)"><Truck/></g>
 <path d="M16 80H40M27 92H44M7 105H34" stroke="white" strokeWidth="4" strokeLinecap="round"/>
 </svg>
}
