import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#42319c" d="M0 0H260V156H0Z"/>
 {Array.from({length:12},(_,i)=><path key={i} fill="#5943bd" transform={'rotate('+30*i+' 130 83)'} d="M130 83 108-80H152Z"/>)}
 <circle cx="130" cy="76" r="64" fill="#9571ed"/>
 <circle cx="130" cy="76" r="57" fill="#381e84"/>
 {Array.from({length:22},(_,i)=><rect key={i} transform={'translate('+(i%2?195+i*17%55:12+i*17%55)+' '+(10+i*31%131)+') rotate('+i*37+')'} width="5" height="11" rx="2" fill={['#ff537e','#ffe454','#81ffde'][i%3]}/>)}
 <g stroke="#25194d" strokeWidth="4" strokeLinejoin="round">
 <path fill="#ffbf28" fillRule="evenodd" d="M98 39H60Q61 92 111 91L110 79Q80 78 75 53H98ZM162 39H200Q199 92 149 91L150 79Q180 78 185 53H162Z"/>
 <path fill="#fc9d24" d="M120 89H140V108L155 119H105L120 108Z"/>
 <path fill="#ffcc32" d="M89 33H171Q171 95 130 101Q89 95 89 33Z"/>
 <rect x="84" y="24" width="92" height="15" rx="7" fill="#ffeb87"/>
 <path fill="#fff3b6" d="M130 45 137 57 151 59 141 70 143 84 130 77 117 84 119 70 109 59 123 57Z"/>
 <rect x="96" y="116" width="68" height="20" rx="5" fill="#ff555a"/>
 <path fill="#7edaff" d="M0 156V127L70 115 96 156ZM260 156V123L186 111 165 156Z"/>
 </g>
 <path stroke="#fff7c6" strokeWidth="4" strokeLinecap="round" d="M100 48 103 64M113 125H147"/>
 </svg>
}
