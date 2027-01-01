import React from 'react'
import {Ship,Crane,Lighthouse,Warehouse,Waves,Box} from './Cover'
import {berths,held,places} from './rules.mjs'

export const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
const press=(label,run)=>({role:'button',tabIndex:0,'aria-label':label,onClick:run,onKeyDown:e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();run()}}})
function Tag({y,children,tone='#244a61',w=86}){
 return <g transform={'translate(0 '+y+')'}><rect x={-w/2} y="-14" width={w} height="26" rx="13" fill={tone} stroke="#fff" strokeWidth="2"/>
 <text textAnchor="middle" y="5" fontSize="15" fontWeight="800" fill="#fff">{children}</text></g>
}
export default function Scene({g,now,open,collect}){
 const n=berths(g),boxes=Math.min(7,Math.ceil(held(g)/10))
 return <svg className="pt-scene" viewBox="0 0 600 340" role="group" aria-label="Toàn cảnh bến cảng">
 <defs><linearGradient id="pt-sky" x2="0" y2="1"><stop stopColor="#8edcf9"/><stop offset="1" stopColor="#e5f9ff"/></linearGradient>
 <linearGradient id="pt-sea" x2="0" y2="1"><stop stopColor="#86e0ee"/><stop offset="1" stopColor="#2fa6d2"/></linearGradient></defs>
 <rect width="600" height="120" fill="url(#pt-sky)"/><circle cx="92" cy="34" r="20" fill="#ffe36e"/>
 <g className="pt-cloud" fill="#fff"><path d="M170 42q8 -18 25 -9q16 -16 29 4q19 2 10 17H168q-13 -4 2 -12Z"/><path d="M392 28q6 -13 19 -6q12 -12 22 3q14 2 7 12H390q-9 -3 2 -9Z"/></g>
 <path d="M0 92Q50 54 112 90Q160 66 212 92Z" fill="#8ed3a2"/>
 <rect y="88" width="600" height="180" fill="url(#pt-sea)"/>
 <Waves y={108}/><Waves y={158} n={7}/><Waves y={206} n={8}/>
 <g transform="translate(545 104) scale(.82)"><Lighthouse lv={g.up.light}/></g>
 {g.away.map((s,k)=>{
  const back=s.until<=now,x=50+k*82,y=k%2?160:132
  return <g key={s.id} transform={'translate('+x+' '+y+')'} className={back?'pt-tap':''} {...(back?press('Nhận '+s.pay+' xu từ '+places[s.place][0],()=>collect(s)):{})}>
  <g className="pt-float" style={{animationDelay:-k*.7+'s'}}><g transform={'scale('+(back?-.5:.5)+' .5)'}><Ship cls={s.cls} own={s.own} load={back&&!s.cargo?0:4}/></g></g>
  {back?<Tag y={-46} tone="#cf6a12">+{s.pay} xu</Tag>:<Tag y={-46} w={64}>{clock(s.until-now)}</Tag>}
  <rect x="-47" y="-62" width="94" height="76" fill="transparent"/>
  </g>
 })}
 {Array.from({length:3},(_,k)=>{
  const s=g.ships[k],x=[112,300,488][k]
  if(!s)return <g key={k} transform={'translate('+x+' 238)'}>
   <ellipse cy="5" rx="20" ry="5" fill="#1f6f9a55"/><path d="M-11 4L-6 -15H6L11 4Z" fill={k<n?'#ff8a5b':'#a9b6bf'} stroke="#4b3a3d" strokeWidth="2"/><path d="M-8 -6H8" stroke="#fff" strokeWidth="4"/>
   <text textAnchor="middle" y="-22" fontSize="15" fontWeight="800" fill="#123f57">{k<n?'Bến trống':'🔒'}</text></g>
  const late=now>s.due
  return <g key={s.id} className="pt-tap" transform={'translate('+x+' 246)'} {...press('Xếp hàng lên tàu đi '+places[s.place][0],()=>open(s.id))}>
   <g className="pt-float" style={{animationDelay:-k+'s'}}><Ship cls={s.cls} own={s.own}/></g>
   <Tag y={-62} w={104} tone={late?'#b93332':'#244a61'}>{places[s.place][1]} {late?'Trễ giờ':clock(s.due-now)}</Tag>
   <rect x="-92" y="-98" width="184" height="116" fill="transparent"/></g>
 })}
 <path d="M0 262H600V340H0Z" fill="#ecd7ab"/><path d="M0 262H600" stroke="#fff6dd" strokeWidth="5"/>
 <path d="M0 322H600V340H0Z" fill="#a9845a"/><path d="M0 290H600" stroke="#dcc08a" strokeWidth="3" strokeDasharray="18 12"/>
 {[40,190,340,490].map(x=><g key={x}><circle cx={x} cy="331" r="7" fill="#433c40"/><circle cx={x} cy="331" r="3" fill="#a9845a"/></g>)}
 {Array.from({length:g.up.crane+1},(_,k)=><g key={k} transform={'translate('+[206,394,30,566][k]+' 284) scale('+(k>1?.62:.8)+')'}><Crane c={k+1}/></g>)}
 <g transform="translate(232 318)"><Warehouse lv={g.up.yard}/></g>
 {Array.from({length:boxes},(_,k)=><Box key={k} x={74+(k%4)*29+(k>3?13:0)} y={318-(k>3?18:0)} w={25} c={k+1}/>)}
 <g transform="translate(470 316)" stroke="#4b3a3d" strokeWidth="2" strokeLinejoin="round"><path d="M-34 -4l6 -6H24l-6 6Z" fill="#fff"/><rect x="-34" y="-26" width="42" height="22" fill="#ff9ac0"/><path d="M8 -20H24L32 -10V-4H8Z" fill="#fff8ea"/><path d="M13 -16H22L26 -10H13Z" fill="#7fd4ee"/><circle cx="-22" cy="-2" r="6" fill="#433c40"/><circle cx="20" cy="-2" r="6" fill="#433c40"/></g>
 </svg>
}
