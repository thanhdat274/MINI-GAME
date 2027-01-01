import React from 'react'
export default function Machine({index,running,icon}){
 const color=['#ffb449','#f47e5c','#78b2eb','#53caa1'][index]
 return <svg aria-hidden="true" viewBox="-78 -63 156 105" stroke="#304052" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
 <ellipse cx="4" cy="33" rx="68" ry="8" fill="#323e4938" stroke="none"/>
 <rect x="-69" y="12" width="140" height="19" rx="8" fill="#4d6371"/>
 {[-59,-41,-23,-5,13,31,49,63].map(x=><circle key={x} cx={x} cy="22" r="4" fill="#d8e6e8"/>)}
 <path className={running?'fc-belt':''} d="M-64 13H69" stroke="#ffe5aa" strokeWidth="3" strokeDasharray="6 6"/>
 <path d="M-29 -32V-51H-14V-32M4 -32V-45H18V-32" fill="#8390a5"/>
 <rect x="-33" y="-57" width="23" height="8" rx="2" fill={color}/>
 <circle cx="12" cy="-44" r="7" fill={running?'#88ff72':'#ffd752'}/>
 <rect x="-40" y="-36" width="77" height="59" rx="12" fill={color}/>
 <path d="M-32 -24Q-32 -30 -23 -30H14" stroke="white" opacity=".65" strokeWidth="4" fill="none"/>
 <rect x="-31" y="-21" width="59" height="32" rx="12" fill="#30495a"/>
 <path d="M-14 -9v5M12 -9v5" stroke="#fff7cf" strokeWidth="6"/>
 <path d="M-6 -4Q-1 4 4 -4" fill="none" stroke="#fff7cf"/>
 <path d="M-24 0h5M17 0h5" stroke="#ff9a91" strokeWidth="4"/>
 <path d="M-18 17H-8M-1 17H10"/>
 <g className={running?'fc-pack':''}><rect x="39" y="-12" width="26" height="23" rx="4" fill="#ffeaba"/>
 <text x="52" y="6" fontSize="18" stroke="none" textAnchor="middle">{icon}</text></g>
 </svg>
}
