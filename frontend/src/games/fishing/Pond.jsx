import React from 'react'
import {Fish} from './Cover'
import {waters} from './rules.mjs'
function Landscape({id}){
 const [,,top,sky,surface,deep]=waters[id]
 return <>
  <defs>
   <linearGradient id="lakeSky" x2="0" y2="1"><stop stopColor={top}/><stop offset="1" stopColor={sky}/></linearGradient>
   <linearGradient id="lakeWater" x2="0" y2="1"><stop stopColor={surface}/><stop offset="1" stopColor={deep}/></linearGradient>
  </defs>
  <rect width="640" height="170" fill="url(#lakeSky)"/>
  <circle cx="422" cy="79" r="54" fill="#fffec5" opacity=".23"/>
  <circle cx="422" cy="79" r="37" fill={id===3?'#d6fcff':'#fff2b6'}/>
  {id===3?Array.from({length:26},(_,i)=><circle key={i} cx={i*173%640} cy={i*77%130} r={1+i%2} fill="#fffbc1"/>):
   <g fill="#fff" opacity=".58"><ellipse cx="100" cy="52" rx="70" ry="8"/><ellipse cx="126" cy="44" rx="31" ry="13"/><ellipse cx="535" cy="40" rx="58" ry="8"/></g>}
  <path d="M0 100 72 48 112 100 203 65 292 128 364 89 464 136 551 71 640 95V165H0Z" fill={deep} opacity=".36"/>
  <path d="M0 86Q130 99 193 142L284 119 389 151 528 117 640 89V170H0Z" fill={deep} opacity=".72"/>
  {id===0&&[0,1,2].map(i=><g key={i} transform={'translate('+(55+i*83)+' '+(103+i%2*13)+')'}>
   <rect width="53" height="42" fill="#ffe9ab"/><path d="M-9 4 22-22 63 4Z" fill="#bd604b"/><rect x="22" y="18" width="10" height="24" fill="#57404a"/>
  </g>)}
  {id===1&&<g transform="translate(398 116)"><path d="M-68 26H44L31 40H-49Z" fill="#542f4e"/><path d="M-12 22V-32L24 22Z" fill="#ffe7c4"/></g>}
  {id>=2&&[0,1,2].map(i=><g key={i} transform={'translate('+(558+i*32)+' 158) scale('+(1-i*.18)+')'}>
   <path d="M0 0Q6-42-22-80" stroke="#6c5360" strokeWidth="9" fill="none"/>
   <path d="M-23-80Q-56-115-85-75L-28-76Q-65-72-61-39L-19-75Q22-35 27-50L-9-77Q24-90 45-65Q29-109-19-83" fill="#126662"/>
  </g>)}
  <rect y="153" width="640" height="207" fill="url(#lakeWater)"/>
  <g className="pondRipples">{Array.from({length:35},(_,i)=><rect key={i} x={i*171%624} y={156+i*49%195} width={11+i%5*8} height="3" rx="2" fill="#ddffff" opacity=".28"/>)}</g>
  {Array.from({length:9},(_,i)=><ellipse key={i} cx={422+Math.sin(i)*15} cy={160+i*8} rx={38-i*3} ry="2" fill="#fff3bb" opacity=".46"/>)}
  {id===0&&[0,1,2,3].map(i=><g key={i} transform={'translate('+(514+i*35)+' '+(289+i%2*25)+')'}>
   <ellipse rx="27" ry="9" fill="#7fc668"/><path d="M0 0Q-23-6-12-20L-5-12 0-28 7-13 16-20Q18-5 0 0" fill="#ffa3bd"/>
  </g>)}
 </>}
export function Pond({id,phase}){
 const cast=['wait','bite','early','miss','fight'].includes(phase)
 return <svg className="pond" viewBox="0 0 640 360" aria-label={waters[id][0]}>
  <Landscape id={id}/>
  <g stroke="#33243c" strokeWidth="5" strokeLinejoin="round">
   <path d="M29 287V346M171 283V335" stroke="#714735" strokeWidth="19"/>
   <path d="M0 274H206V303H0" fill="#ac663f"/>
   <path d="M0 241H163L206 277H0" fill="#edab68"/>
   <path d="M71 230 159 242 166 285" stroke="#293b61" strokeWidth="24" fill="none"/>
   <path d="M54 234Q49 145 108 166L131 230Z" fill="#fb9844"/>
   <circle cx="99" cy="146" r="35" fill="#ffcc96"/>
   <path d="M40 138 70 119Q90 63 126 114L161 126Z" fill="#ffdc64"/>
   <path d="M117 143v6M106 190 164 205" strokeLinecap="round"/>
   <path d={cast?'M137 224Q274 30 366 117':'M137 224Q222 77 204 40'} strokeWidth="7" strokeLinecap="round" fill="none"/>
   <path d="M91 191 155 206" stroke="#ffba73" strokeWidth="18" strokeLinecap="round"/>
  </g>
  {cast&&<>
    <path d="M366 116Q374 199 399 252" stroke="#fff" strokeWidth="2" fill="none"/>
    <ellipse cx="399" cy="258" rx="43" ry="9" fill="none" stroke="#fff" strokeWidth="3" opacity=".65"/>
    <g className={phase==='bite'||phase==='fight'?'fishBite':'fishFloat'}>
     <rect x="388" y="228" width="22" height="35" rx="11" fill="white" stroke="#382639" strokeWidth="3"/>
     <path d="M389 245V239A10 10 0 0 1 409 239V245Z" fill="#ff434e"/>
    </g>
    {phase==='bite'&&<text x="421" y="209" fontSize="64" fontWeight="900" stroke="#45283a" strokeWidth="6" paintOrder="stroke" fill="#ffdd54">!</text>}
  </>}
 </svg>
}
export function Tank({ids}){
 return <svg className="pond" viewBox="0 0 640 330" aria-label="Bể cá cá nhân">
  <rect width="640" height="330" fill="#146387"/>
  <path d="M0 0H250L105 330H0ZM380 0H460L320 330H228Z" fill="#8cf5ff" opacity=".12"/>
  <path d="M0 279Q108 256 308 293T640 275V330H0Z" fill="#e8bd7e"/>
  {Array.from({length:13},(_,i)=><g key={i} transform={'translate('+(i*53)+' 293)'}>
    <path d={'M0 0Q-24-40 3 -'+(44+i%4*18)+'Q-8-27 17 0Z'} fill={i%2?'#2eab83':'#58d092'}/>
    <circle cx="18" cy={-70-i*47%190} r={3+i%5} stroke="#d7ffff" fill="none" opacity=".65"/>
  </g>)}
  {ids.map((id,i)=><g key={id} transform={'translate('+(110+i%4*140)+' '+(70+Math.floor(i/4)*118+i%3*17)+') scale('+(i%2?-1:1)+' 1)'}>
    <g className="tankSwim" style={{animationDelay:-i*1.7+'s'}}><Fish id={id}/></g>
  </g>)}
 </svg>
}
