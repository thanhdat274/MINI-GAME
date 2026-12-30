import React from 'react'
export function Customer({id,mood}){
 const skin=['#ffca96','#e49b68','#ffb891','#bc7654'][id%4]
 const hair=['#462637','#30314c','#864335','#5c374e'][id%4]
 return <svg viewBox="0 0 100 94" aria-hidden="true">
  <g stroke="#382135" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
   <path fill={['#61cacc','#ff9457','#a899ff','#f2bc42'][id%4]} d="M13 94Q14 67 50 67T87 94"/>
   {id%2===0&&<><circle cx="19" cy="35" r="15" fill={hair}/><circle cx="81" cy="35" r="15" fill={hair}/></>}
   <rect x="16" y="15" width="68" height="63" rx="28" fill={skin}/>
   <path fill={hair} d={id%2?'M16 48Q3 19 27 14L23 5 44 9 61 3 63 9Q96 11 84 47L71 29Q58 37 44 28L26 39 29 28Z':'M16 49Q5 6 50 9T84 49L72 30 65 39 49 26 35 38 29 32Z'}/>
   <path strokeWidth="5" d="M36 47v5m28-5v5"/>
   {mood==='angry'?<path d="M27 38 42 43M58 43 73 38M43 66Q50 56 57 66" fill="none"/>:<path d={mood==='happy'?'M39 59Q50 80 61 59Z':'M43 60Q50 67 57 60'} fill={mood==='happy'?'#fa6172':'none'}/>}
   <path stroke="#ef7670" strokeWidth="4" d="M25 57h6m38 0h6"/>
  </g>
 </svg>
}
export default function KitchenCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
  <path d="M0 0H260V156H0Z" fill="#76d9cf"/>
  <path d="M0 120H260V156H0Z" fill="#db7f49"/>
  {Array.from({length:10},(_,i)=><path key={i} d={'M'+i*26+' 0h26v19a13 13 0 0 1-26 0Z'} fill={i%2?'#fff0ca':'#fa5361'}/>)}
  <g transform="translate(30 33) rotate(-6 80 70)" stroke="#442939" strokeWidth="4" strokeLinejoin="round">
   <path fill="#fff9df" d="M24 74Q3 57 29 36 61 9 124 36 148 45 139 73Z"/>
   <path fill="#ffbd47" d="M20 72Q12 21 80 21T140 72Z"/>
   <path d="M35 49 111 81M53 32 126 61M37 72 104 31M75 76 124 46" stroke="#ec8930"/>
   <path fill="#90422c" d="M20 81H143Q157 95 131 103H28Q6 99 20 81Z"/>
   <path fill="#91d94f" d="M20 69Q-2 99 37 87L62 94 87 85 103 94 122 86Q163 98 142 69Z"/>
   <path fill="#ffbe50" d="M16 99H145Q145 122 118 122H41Q16 122 16 99Z"/>
   <path fill="#ff5b70" d="M150 46H203L193 116H159Z"/>
   <path fill="none" d="M178 42 188 18H205"/>
   <rect x="146" y="42" width="61" height="10" rx="5" fill="#fff7d9"/>
   <circle cx="176" cy="80" r="12" fill="#fff"/>
  </g>
 </svg>
}
