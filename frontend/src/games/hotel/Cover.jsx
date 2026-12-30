import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#2c3f8f" d="M0 0H260V156H0Z"/><circle cx="214" cy="30" r="15" fill="#ffe9a8"/>
 {[[24,22],[58,44],[92,14],[176,18],[240,62],[16,74]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2" fill="#fff"/>)}
 <path fill="#22316f" d="M0 156V92h34V72h30v84ZM196 156V80h28v20h36v56Z"/>
 <g stroke="#1b1c3d" strokeWidth="3.500" strokeLinejoin="round">
 <path fill="#ff6f7d" d="M66 44 78 24H182L194 44Z"/><path fill="#fff0d0" d="M72 44H188V146H72Z"/>
 <rect x="92" y="8" width="76" height="24" rx="7" fill="#ffd04a"/>
 {[0,1,2,3].flatMap(x=>[0,1].map(y=><rect key={x+'-'+y} x={81+x*26} y={53+y*28} width="19" height="19" rx="3" fill={(x+y)%3?'#ffd85c':'#7cc7ee'}/>))}
 <path fill="#4d6fdc" d="M112 146V112H148V146Z"/><path fill="#ff6f7d" d="M104 112 110 101H150L156 112Z"/><path d="M130 112V146"/>
 </g>
 {[0,1,2,3,4].map(i=><path key={i} fill="#c93b57" transform={'translate('+(102+i*14)+' 14)'} d="m0 0 2 4 4 1-3 3 1 5-4-2-4 2 1-5-3-3 4-1Z"/>)}
 <path fill="#46a06d" d="M0 146H260V156H0Z"/><path fill="#d8dcf2" d="M104 146H156L164 156H96Z"/>
 <g stroke="#1b1c3d" strokeWidth="3"><path fill="#3f9d6b" d="M34 148V130q0-9 10-9t10 9v18Z"/><circle cx="44" cy="112" r="9" fill="#ffd9b8"/><path fill="#7a4a2b" d="M35 111q0-10 9-10t9 10q-9-4-18 0Z"/><rect x="58" y="129" width="16" height="19" rx="3" fill="#f2a33a"/><path fill="none" d="M62 129v-6h8v6"/>
 <path fill="#8a4fd6" d="M204 148V130q0-9 10-9t10 9v18Z"/><circle cx="214" cy="112" r="9" fill="#ffd9b8"/><path fill="#ffd74a" d="m205 105 2-9 4 4 3-6 3 6 4-4 2 9Z"/></g>
 </svg>
}
