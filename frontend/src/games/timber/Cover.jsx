import React from 'react'
export default function TimberCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#10565a" d="M0 0H260V156H0Z"/>
 <circle cx="130" cy="77" r="71" fill="#187572"/>
 <ellipse cx="130" cy="136" rx="84" ry="11" fill="#093e44"/>
 {[0,1,2,3,4,5,6,7].map(i=><g key={i} transform={'translate(130 '+(125-13*i)+') scale('+(i%2?-1:1)+' 1)'} stroke="#733820" strokeLinejoin="round">
 {[0,1,2].map(j=><g key={j} transform={'translate('+((j-1)*18+(i===4&&j===2?36:0))+' '+((j-1)*5+(i===4&&j===2?-10:0))+')'}>
 <path fill="#ffdc88" d="M-36 5l54-15 18 5-54 15Z"/>
 <path fill={i===4&&j===2?'#ff735c':'#eba451'} d="M-18 10l54-15v12l-54 15Z"/>
 <path fill="#bf6431" d="M-36 5l18 5v12l-18-5Z"/>
 </g>)}</g>)}
 <path fill="#fff2a9" d="M39 25l4 12 12 4-12 4-4 12-4-12-12-4 12-4zm180 65 3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/>
 </svg>
}
