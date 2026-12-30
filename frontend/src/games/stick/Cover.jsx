import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#382755" d="M0 0H260V156H0Z"/>
 <circle cx="130" cy="72" r="66" fill="#ff875f"/>
 <circle cx="130" cy="72" r="49" fill="#ffce68"/>
 <path d="M0 88 47 55 88 91 152 66 199 92 260 44V156H0Z" fill="#a24a70"/>
 <path d="M0 96 53 81 105 114 200 84 260 95V156H0Z" fill="#58366a"/>
 {[0,1].map(i=><g key={i} transform={i?'translate(260 0) scale(-1 1)':''}>
 <path d="M0 119H98L80 156H0Z" fill="#191c3d"/>
 <path d="M0 119H98" stroke={i?'#40daff':'#ff594b'} strokeWidth="7"/>
 <g fill="#19172f" stroke="#19172f" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
 <circle cx="74" cy="51" r="11"/>
 <path d="M72 65 61 87 43 93 29 112M61 87 80 96 78 113M50 58 41 71 71 64 89 76 107 64" fill="none"/>
 <path d="M61 47 85 53M62 47 37 35 22 38" stroke={i?'#40daff':'#ff473c'} strokeWidth="6" fill="none"/>
 </g>
 <path d="M102 71 128 20 133 31 110 75Z" fill="#fff" stroke="#2c2550" strokeWidth="2"/>
 </g>)}
 <path fill="#fff" d="M130 12 134 39 152 31 141 46 157 52 135 54 130 75 124 53 104 48 119 43 109 30 126 39Z"/>
 </svg>
}
