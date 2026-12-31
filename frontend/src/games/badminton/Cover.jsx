import React from 'react'
export function Shuttle({x,y,a=0,s=1}){
 return <g transform={'translate('+x+' '+y+') rotate('+a+') scale('+s+')'} stroke="#123046" strokeWidth="1.8" strokeLinejoin="round">
 <path d="M-4 -5L-26 -13Q-32 -8 -28 -4Q-33 0 -28 4Q-32 8 -26 13L-4 5Z" fill="white"/>
 <path d="M-28 -4L-5 -2M-28 4L-5 2" stroke="#7aafbc"/>
 <path d="M-6 -6h6a6 6 0 0 1 0 12h-6Z" fill="#ffdd50"/>
 </g>
}
export default function BadmintonCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#124673" d="M0 0h260v156H0z"/>
 <path fill="#008d87" d="M0 96L260 18v138H0Z"/>
 <path d="M0 141L260 61M30 86l137 70" stroke="#fff" opacity=".5" strokeWidth="4"/>
 <g transform="rotate(34 109 75)" stroke="#132845">
 <path d="M109 85v96" strokeWidth="9"/><path d="M109 116v65" stroke="#ff6952" strokeWidth="17"/>
 <ellipse cx="109" cy="56" rx="36" ry="47" fill="#d2fffd" strokeWidth="12"/>
 <ellipse cx="109" cy="56" rx="36" ry="47" fill="none" stroke="#ffcc44" strokeWidth="6"/>
 {[-2,-1,0,1,2].map(i=><path key={i} d={'M'+(109+10*i)+' '+(15+i*i*2)+'V'+(97-i*i*2)+'M'+(78+i*i*2)+' '+(56+i*13)+'h'+(62-i*i*4)} opacity=".6"/>)}
 </g>
 <path d="M153 102l30 3-37 8 42-2-25 13 44-10" fill="#ffcb53"/>
 <Shuttle x={209} y={104} s={2} a={-65}/>
 </svg>
}
