import React from 'react'
export default function BridgeCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#75d4f8" d="M0 0H260V156H0Z"/>
 <circle fill="#ffefac" cx="194" cy="33" r="23"/>
 <path fill="#6496ac" d="M0 68L64 9l58 65 30-36 66 56 42-47v70H0"/>
 <path fill="#fff" d="M39 32L64 9l26 29-25-10-9 7-4-9z"/>
 <path fill="#36867c" d="M0 38L130 98l130-65v85H0"/>
 <path fill="#16afc7" d="M0 106h260v50H0z"/>
 <path stroke="#adf5ea" strokeWidth="3" d="M68 128h50m36 12h42m-80 7h20m-6-30h26"/>
 <path fill="#8e5240" d="M0 88h55l-7 43-48 18zm260 0h-52l7 36 45 19"/>
 <path stroke="#a5d64e" strokeWidth="11" d="M0 97h55m150 0h55"/>
 <path stroke="#243957" strokeWidth="10" d="M0 88h260"/>
 <path fill="#ffbc27" stroke="#382d45" strokeWidth="2" d="M98 56h44v25H98zm44 6h13l10 11v8h-23z"/>
 <path fill="#2c4956" d="M146 65h8l6 8h-14z"/>
 {[108,132,154].map(x=><circle key={x} fill="#233147" cx={x} cy="81" r="6"/>)}
 <path fill="none" stroke="#ff623d" strokeWidth="6" strokeLinejoin="round" d="M46 89l42-42 42 42 42-42 42 42H46M88 47h84"/>
 {[46,88,130,172,214].map((x,i)=><circle key={x} fill="#ffda63" stroke="#893531" strokeWidth="2" cx={x} cy={i%2?47:89} r="5"/>)}
 </svg>
}
