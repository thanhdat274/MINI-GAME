import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#7956e9"/>
 <circle cx="130" cy="85" r="103" fill="#916df8"/>
 <g stroke="#30245d" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
 <g transform="rotate(-9 115 80)">
 <rect x="65" y="18" width="111" height="128" rx="12" fill="#392c78"/>
 <rect x="61" y="12" width="111" height="128" rx="12" fill="#fffbed"/>
 <path d="M84 70L89 43L106 55Q116 51 126 55L145 43L148 76Q152 103 116 104Q78 103 84 70Z" fill="#ffbe54"/>
 <path d="M101 73v3m29-3v3m-23 10q4 7 9 0q4 7 9 0M79 80l11 2m52 0l12-2M90 119h51" fill="none"/>
 {[80,102,124,146].map(x=><path key={x} d={'M'+x+' 8v13'}/>)}
 </g>
 <path fill="#54e6d3" d="M17 27h48q10 0 10 10v24q0 10-10 10H50l-16 14V71H17Q7 71 7 61V37Q7 27 17 27Z"/>
 <path d="M23 44h36M23 55h20"/>
 <g transform="rotate(37 184 88)"><rect x="172" y="36" width="24" height="86" rx="6" fill="#ff737a"/><path d="M172 55h24v61l-12 21-12-21Z" fill="#ffdc58"/><path d="M172 116h24l-12 21Z" fill="#fff3dd"/></g>
 <path d="M209 32q3-16 19-12t6 17l-11 9v6m0 10v1" stroke="#fff" strokeWidth="7" fill="none"/>
 <path fill="#fff39e" d="M220 90l6 15 15 5-15 6-6 16-6-16-15-6 15-5Z"/>
 </g></svg>
}
