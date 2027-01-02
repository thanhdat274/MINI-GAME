import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#201843" d="M0 0h260v156H0z"/>
 <circle cx="130" cy="78" r="65" fill="#6136ae"/>
 {['#42eeef','#bd91ff','#ff6da9','#ffd45c'].map((color,i)=><g key={i} fill={color} transform={'translate('+(20+i*56)+' 0) skewX(-6)'}>
 <rect width="49" height="156" opacity=".15"/>
 {[8,54,110].map((y,j)=><rect key={j} x="3" y={y+i*13%32} width="43" height="11" rx="5"/>)}</g>)}
 <path d="M106 100V43l65-14v60a17 14 0 1 1-12-14V52l-41 9v39a17 14 0 1 1-12-14" stroke="#241850" strokeWidth="7" fill="white" strokeLinejoin="round"/>
 </svg>
}
