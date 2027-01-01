import React from 'react'

// Áo, tóc của từng kiểu khách, theo thứ tự `types` trong rules.mjs
const looks=[['#3f9d6b','#7a4a2b'],['#f0668a','#3a2a4d'],['#f2a33a','#5b3a22'],['#46557e','#22212e'],['#8a4fd6','#e8b53c'],['#e0398d','#f4d35e'],['#4b5b52','#8d8d96']]
export function Guest({type,mood=3}){
 const [cloth,hair]=looks[type]
 return <svg className="hotel-guest" viewBox="0 0 48 60" aria-hidden="true">
 {type===0&&<rect x="9" y="29" width="30" height="24" rx="8" fill="#d5713a"/>}
 {type===2&&<g><circle cx="41" cy="38" r="6" fill="#ffd9b8"/><path d="M34 60V50q0-6 7-6t7 6v10z" fill="#58b7e8"/></g>}
 <path d="M11 60V43q0-11 13-11t13 11v17z" fill={cloth}/>
 {type===3&&<path d="M20 33h8l-4 17z" fill="#fff"/>}{type===3&&<path d="M23 35h3l1 10-3 4-2-4z" fill="#e2474f"/>}
 {type===1&&<path d="M24 46c-3-6-9-2-6 2l6 6 6-6c3-4-3-8-6-2z" fill="#ffe1e8"/>}
 {type===4&&<path d="M12 40q12 9 24 0" stroke="#ffd74a" strokeWidth="3" fill="none"/>}
 <circle cx="24" cy="20" r="12" fill="#ffd9b8"/>
 <path d={type===1?'M10 30V19Q11 6 24 6t14 13v11q-4-2-4-12-10 0-14-5-2 6-6 6 0 8-4 11z':'M12 19Q12 6 24 6t12 13q-6-1-9-5-6 5-15 5z'} fill={hair}/>
 {type===4&&<path d="M14 9 16 1l5 4 3-5 3 5 5-4 2 8z" fill="#ffd74a" stroke="#b9861d"/>}
 {type===5&&<g fill="#2a2238"><rect x="14" y="17" width="9" height="7" rx="3"/><rect x="26" y="17" width="9" height="7" rx="3"/><path d="M22 19h5v2h-5z"/></g>}
 {type===6&&<g><path d="M8 12h32l-5-3Q33 2 24 2T13 9z" fill="#3a463f"/><circle cx="37" cy="45" r="6" fill="#cfeaf5" stroke="#2a2238" strokeWidth="2"/><path d="m41 50 4 5" stroke="#2a2238" strokeWidth="3"/></g>}
 {type===0&&<path d="M11 14Q12 4 24 4t13 10z" fill="#d5713a"/>}
 <circle cx="20" cy="21" r="1.700" fill="#2a2238"/><circle cx="29" cy="21" r="1.700" fill="#2a2238"/>
 <path d={mood>1?'M20 26q4 4 9 0':'M20 28q4-4 9 0'} stroke="#2a2238" strokeWidth="1.800" fill="none" strokeLinecap="round"/>
 </svg>
}
const walls=[null,['#ffe7c2','#f0c88b','#6cb2dd'],['#d8ecff','#9fc4ea','#4f7fd0'],['#f1dcff','#cda3ef','#8a45c9']]
export function RoomArt({tier,state,type,mood}){
 const [wall,floor,bed]=walls[tier],lit=state!=='free'
 return <svg viewBox="0 0 100 74" preserveAspectRatio="xMinYMid slice" aria-hidden="true">
 <path fill={wall} d="M0 0H100V74H0z"/><path fill={floor} d="M0 58H100V74H0z"/>
 <rect x="8" y="10" width="24" height="24" rx="3" fill={lit?'#ffe67a':'#a9d8f3'} stroke="#fff" strokeWidth="3"/><path d="M20 10v24M8 22h24" stroke="#fff" strokeWidth="2"/>
 {tier>1&&<g><rect x="42" y="12" width="17" height="13" rx="2" fill="#fff" stroke="#b98a3e" strokeWidth="2"/><path d="m44 23 5-6 4 4 3-3 2 5z" fill="#5fae7b"/></g>}
 {tier>2&&<path d="M76 0v7m-9 7q9-12 18 0z" stroke="#c79324" strokeWidth="2" fill="#ffd74a"/>}
 <path d="M45 66V36q0-4 4-4h3v34z" fill="#8a5a3a"/>
 <rect x="50" y="46" width="44" height="17" rx="5" fill={bed}/><rect x="52" y="41" width="15" height="10" rx="4" fill="#fff"/><path d="M53 63v5M91 63v5" stroke="#8a5a3a" strokeWidth="4"/>
 {state==='dirty'&&<g><path d="M54 48q9-10 17 0t20-3v12H54z" fill="#fff" opacity=".9"/><path d="m10 66 10-6 6 6zM30 69l6-7 7 7z" fill="#a8764b"/><circle cx="26" cy="54" r="3" fill="#7fae52"/><path d="M66 38l5 6M84 36l-4 7" stroke="#8c7a5b" strokeWidth="3"/></g>}
 {(state==='stay'||state==='pay')&&<svg x="8" y="18" width="40" height="52" viewBox="0 0 48 60"><Guest type={type} mood={mood}/></svg>}
 </svg>
}
