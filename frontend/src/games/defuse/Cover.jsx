import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#123748" d="M0 0h260v156H0z"/>
 <path d="M-30 131 103-13M8 160 141 16M144 177 280 29" stroke="#185169" strokeWidth="21"/>
 <g transform="rotate(-7 130 78)" stroke="#0b1e30" strokeWidth="5">
 <rect x="97" y="8" width="66" height="41" rx="10" fill="#617d8c"/>
 <rect x="38" y="24" width="184" height="116" rx="13" fill="#638394"/>
 <rect x="46" y="31" width="168" height="101" rx="10" fill="#344b62"/>
 <rect x="57" y="42" width="146" height="43" rx="6" fill="#251f32"/>
 <text x="130" y="75" fill="#ff6555" stroke="none" textAnchor="middle" fontFamily="monospace" fontWeight="900" fontSize="37">00:09</text>
 {[0,1,2].map(i=><rect key={i} x={58+i*34} y="94" width="29" height="26" rx="6" fill={['#ffd450','#6eedcd','#ff8060'][i]}/>)}
 <circle cx="182" cy="107" r="17" fill="#ff4e3c"/>
 </g>
 <path d="M208 6v17m11 4 18-13m-13 23h19" stroke="#ffd677" strokeWidth="6" strokeLinecap="round"/>
 </svg>
}
