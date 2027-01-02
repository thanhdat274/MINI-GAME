import React from 'react'
import {Plane,Cloud,Crew,Tower,Box,Tree,line,livery} from './Cover'
import {phase,bays,sources,sizes} from './rules.mjs'

export const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600);return (h?h+':'+String(Math.floor(s/60)%60).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0')}
export const planeName=c=>sources[c.source][4]+' · máy bay '+sizes[c.size][0].toLowerCase()
export const steps={seat:'Chờ bạn xếp chỗ',fly:'Đang bay',done:'Đã hạ cánh, chờ đón khách'}
const spots=[[150,208],[408,208],[296,294],[552,290]],sky=[112,258,436,582],pad='M-96 0L0 42L96 0L0 -42Z',grow=[.86,.95,1.05]
// Sân bay nhìn 2.5D. Chạm một cổng hoặc chiếc máy bay trên trời để làm việc tiếp theo.
export default function Scene({g,now,work,take}){
 const tap=(go,name)=>({role:'button',tabIndex:0,'aria-label':name,className:'ap-tap',onClick:go,onKeyDown:e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();go()}}})
 return <svg className="ap-scene" viewBox="0 0 660 340" role="group" aria-label="Sân bay">
 <rect width="660" height="340" fill="#bfe6fb"/><circle cx="36" cy="34" r="17" fill="#ffdc5a"/><Cloud x={186} y={30} s={.55}/><Cloud x={512} y={34} s={.6}/><Cloud x={634} y={76} s={.5}/>
 <path d="M0 134Q160 108 330 122T660 116V340H0Z" fill="#a9de8f"/>
 <g stroke={line} strokeWidth="2" strokeLinejoin="round"><path d="M28 156V118H230V156Z" fill="#f4fbff"/><path d="M230 156V118L258 104V142Z" fill="#bcd6e6"/><path d="M18 118Q130 84 242 118L270 104Q160 74 48 102Z" fill="#45b6c9"/><path d="M18 118Q130 84 242 118Z" fill="#7fd6e4"/><path d="M42 126H84V146H42ZM94 126H136V146H94ZM146 126H188V146H146Z" fill="#bfe8ff"/><path d="M198 156V128H220V156Z" fill="#ffd45c"/></g>
 <Tower x={346} y={150}/>
 <path d="M0 186L330 142L660 168V340H0Z" fill="#dfe3ec"/><path d="M452 148L660 126V166L560 170Z" fill="#8790a5"/><path d="M480 153L654 138" stroke="#fff" strokeWidth="4" strokeDasharray="18 12"/>
 <g fill="none" stroke="#f3b93c" strokeWidth="3" strokeDasharray="12 9"><path d="M20 268L330 166L640 236M60 334L420 168"/></g>
 {spots.map(([x,y],k)=>{
  const c=g.planes[k],at=c&&phase(c,now),paint=c&&livery[c.source]
  if(k>=bays(g))return <g key={k} transform={`translate(${x} ${y})`}><path d={pad} fill="#cdd3df" stroke="#aeb6c6" strokeWidth="2"/><Box w={20} h={20} x={-28} c={['#ffb37a','#e88f52','#bf6c35']}/><Box w={16} h={16} x={26} y={6} c={['#8fd0f0','#5fa9cf','#3f7fa5']}/><text y="10" textAnchor="middle" fontSize="24">🔒</text></g>
  return <g key={k} {...tap(()=>c?work(c,at):take(),c?planeName(c)+', '+steps[at].toLowerCase():'Cổng trống '+(k+1))}>
  <g transform={`translate(${x} ${y})`}><path d={pad} transform="translate(0 7)" fill="#8790a5"/><path d={pad} fill={at==='done'?'#c5ecb3':at==='seat'?'#ffe9b0':'#f5f7fb'} stroke="#8790a5" strokeWidth="2"/>
  {!c&&<><circle r="18" fill="#fff" stroke={line} strokeWidth="2"/><path d="M-8 0H8M0 -8V8" stroke="#2b8597" strokeWidth="4.500" strokeLinecap="round"/></>}
  {at==='fly'&&<text y="7" textAnchor="middle" fontSize="20" opacity=".7">🛫</text>}
  {(at==='seat'||at==='done')&&<g transform={`translate(0 14) scale(${grow[c.size]})`}><Plane c={paint} mark={sources[c.source][0]}/></g>}
  {at==='seat'&&<><g transform="translate(18 -76)"><g className="ap-bob"><rect x="-21" y="-17" width="42" height="34" rx="12" fill="#fff" stroke={line} strokeWidth="2"/><text y="8" textAnchor="middle" fontSize="22">💺</text></g></g><Crew x={80} y={18} c="#ff9ac4"/></>}
  {at==='done'&&<g transform="translate(18 -76)"><g className="ap-bob"><rect x="-21" y="-17" width="42" height="34" rx="12" fill="#fff" stroke={line} strokeWidth="2"/><text y="8" textAnchor="middle" fontSize="22">🪙</text></g></g>}</g>
  {at==='fly'&&<g transform={`translate(${sky[k]} 66)`}><Cloud x={-6} y={-6} s={1.15}/><g className="ap-fly"><g transform="rotate(-5) scale(.68)"><Plane c={paint} mark={sources[c.source][0]} fly/></g></g><rect x="-31" y="6" width="62" height="24" rx="12" fill="#fff" stroke={line} strokeWidth="1.800"/><text y="23.500" textAnchor="middle" fontSize="15" fontWeight="800" fill={line}>{clock(c.until-now)}</text></g>}
  </g>})}
 <Tree x={30} y={330} s={1.1}/><g transform="translate(92 326)"><Box w={18} h={16} c={['#f0605a','#d94a45','#b03833']}/><Box w={15} h={13} x={26} y={4} c={['#62b4f2','#3f93d2','#2f74ab']}/></g></svg>
}
