import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#574391" d="M0 0H260V156H0Z"/>
 <circle fill="#ffb64f" cx="135" cy="74" r="58"/>
 {Array.from({length:12},(_,i)=><g key={i} transform={'translate('+i*22+' '+(20+i*31%45)+')'}>
 <path d="M0 0H23V95H0Z" fill={i%2?'#352f67':'#25284c'}/>
 <path stroke={i%2?'#77e8ff':'#ffe66a'} strokeWidth="4" strokeDasharray="5 6" d="M6 7v55M16 7v40"/></g>)}
 <path fill="#373958" d="M0 97H260V156H0Z"/>
 <path d="M0 134H260" stroke="#ffcf74" strokeWidth="4" strokeDasharray="30 14"/>
 {[0,1].map(i=><g key={i} transform={'translate('+(58+i*127)+' 80) rotate(13)'} stroke="#171a39" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
 <path d="M-9 14-16 39-37 36M0 16 19 25 22 47" fill="none" strokeWidth="12"/>
 <path d="M-19-15-40 8M8-10 25 5 37-11" strokeWidth="10" fill="none"/>
 <rect x="-19" y="-22" width="35" height="44" rx="11" fill={i?'#ff4c54':'#238aff'}/>
 <rect x="-22" y="-47" width="43" height="34" rx="12" fill="#ffc285"/>
 <path fill={i?'#30203e':'#2772e4'} d="M-24-36V-48Q-3-66 20-50L23-36Z"/>
 <path d={i?'M-20-29H21':'M-17-35H32'} strokeWidth="8"/>
 <path stroke={i?'white':'#172041'} d="M1-29h1M14-29h1"/>
 {!i&&<path d="M-2-50v5" stroke="#ffd74c" strokeWidth="8"/>}
 {i===1&&<g transform="translate(-31 -5)"><path fill="#ffc83e" d="M-8-12-15-26H7L1-12Q26 23-3 20T-8-12Z"/><path d="M-4-4v13"/></g>}
 </g>)}
 <path d="M102 60h38M91 72h37M105 84h29" stroke="#fff" strokeWidth="4" strokeLinecap="round"/>
 </svg>
}
