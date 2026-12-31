import React from 'react'
export default function MovingCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#75dddc" d="M0 0h260v156H0z"/>
 <circle fill="#ffe286" cx="210" cy="33" r="24"/>
 <path fill="#f9f7df" d="M0 43h64a12 12 0 0 0-17-13 18 18 0 0 0-35-1H0"/>
 <path fill="#41ae78" d="M0 90q45-64 120 0 60-60 140-26v92H0"/>
 <path fill="#344867" d="M0 125l260-22v53H0"/>
 <g stroke="#253853" strokeWidth="3.4" strokeLinejoin="round">
 <path fill="#fff5d4" d="M133 38h69v73h-69z"/>
 <path fill="#fa5947" d="M202 54h29l20 30v27h-49z"/>
 <path fill="#8dd4ef" d="M210 62h17l13 19h-30z"/>
 <path fill="#ffbb23" d="M133 86h69v15h-69z"/>
 <path fill="#253853" d="M124 107h128v11H124z"/>
 {[159,226].map(x=><circle key={x} cx={x} cy="118" r="12" fill="#b2c7cf" strokeWidth="7"/>)}
 <g transform="rotate(-8 90 90)">
 <rect x="27" y="39" width="122" height="53" rx="12" fill="#eb4656"/>
 <rect x="29" y="63" width="119" height="26" rx="10" fill="#ff8c72"/>
 <path fill="#ffce3e" d="M81 50l20-12 11 20-22 9z"/>
 <path fill="#fb5964" d="M23 91V68a10 10 0 0 1 20 0v9h91v-9a10 10 0 0 1 20 0v23z"/>
 </g>
 {[43,133].map((x,i)=><g key={x} transform={'translate('+x+' '+(i?-6:3)+')'}>
 <path strokeWidth="9" d="M-7 123l-12 13m24-13 13 10"/>
 <rect fill={i?'#2f99fd':'#ff9d23'} x="-14" y="100" width="28" height="26" rx="7"/>
 <circle fill="#ffcc93" cy="94" r="16"/>
 <path fill={i?'#2f99fd':'#ff9d23'} d="M-18 92q1-23 27-15l11 12z"/>
 <path d="M4 95v3m7-4v3"/>
 </g>)}
 </g></svg>
}
