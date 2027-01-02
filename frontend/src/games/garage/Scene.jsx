import React from 'react'
import {Car,Mechanic,Box,Tree,line,gearPath} from './Cover'
import {phase,bays,sources,sizes} from './rules.mjs'

export const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600);return (h?h+':'+String(Math.floor(s/60)%60).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0')}
export const carName=c=>sources[c.source][4]+' · sửa '+sizes[c.size][0].toLowerCase()
export const steps={fix:'Chờ bạn lắp hộp máy',dry:'Đang rửa và chờ sơn khô',done:'Xong, chờ trả khách'}
const spots=[[190,188],[430,188],[292,282],[546,282]],pad='M-96 0L0 46L96 0L0 -46Z'
// Gara nhìn 2.5D. Chạm một khoang để làm việc tiếp theo của chiếc xe trong đó.
export default function Scene({g,now,work,take}){
 const tap=(go,name)=>({role:'button',tabIndex:0,'aria-label':name,className:'gx-tap',onClick:go,onKeyDown:e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();go()}}})
 return <svg className="gx-scene" viewBox="0 0 660 340" role="group" aria-label="Xưởng sửa xe">
 <rect width="660" height="340" fill="#d9ecfb"/>
 <path d="M0 24L330 0L660 24V128L330 96L0 128Z" fill="#eef5ff"/><path d="M0 100L330 72L660 100V128L330 96L0 128Z" fill="#8fb4de"/>
 <path d="M0 128L330 96L660 128V340H0Z" fill="#dfe3ec"/><g fill="none" stroke="#cdd3df" strokeWidth="2"><path d="M0 190L330 96L660 190M0 262L560 96M100 96L660 262M0 334L660 138M0 138L660 334"/></g>
 <g stroke={line} strokeWidth="2" strokeLinejoin="round">
 <path d="M36 34L150 24V74L36 84Z" fill="#c99b5c"/><g stroke="none" fontSize="24" textAnchor="middle" transform="translate(93 62) rotate(-5)"><text x="-36">🔧</text><text>🔨</text><text x="36">🪛</text></g>
 <path d="M500 24L622 34V82L500 72Z" fill="#9fdcff"/><path d="M561 29V77M500 48L622 58" fill="none"/></g>
 <g stroke={line} strokeWidth=".07" strokeLinejoin="round"><g transform="translate(306 44) scale(25)"><path className="gx-spin" d={gearPath(1,10)} fill="#f3a93c"/><circle r=".35" fill="#fff"/></g><g transform="translate(350 38) scale(18.8) rotate(18)"><path className="gx-spin gx-back" d={gearPath(1,10)} fill="#62b4f2"/><circle r=".3" fill="#fff"/></g></g>
 {spots.map(([x,y],k)=>{
  const c=g.cars[k],at=c&&phase(c,now)
  if(k>=bays(g))return <g key={k} transform={`translate(${x} ${y})`}><path d={pad} fill="#cdd3df" stroke="#aeb6c6" strokeWidth="2"/><Box w={20} h={22} x={-26} c={['#f3c98b','#dba660','#b98544']}/><Box w={16} h={17} x={24} y={6} c={['#f3c98b','#dba660','#b98544']}/><text y="10" textAnchor="middle" fontSize="24">🔒</text></g>
  return <g key={k} {...tap(()=>c?work(c,at):take(),c?carName(c)+', '+steps[at].toLowerCase():'Khoang trống '+(k+1))} transform={`translate(${x} ${y})`}>
  <path d={pad} transform="translate(0 7)" fill="#8790a5"/><path d={pad} fill={at==='done'?'#c5ecb3':at==='dry'?'#ffe9b0':'#f5f7fb'} stroke="#8790a5" strokeWidth="2"/>
  <path d="M-80 0L0 38L80 0L0 -38Z" fill="none" stroke="#f3b93c" strokeWidth="3" strokeDasharray="10 7"/>
  {!c&&<><circle r="18" fill="#fff" stroke={line} strokeWidth="2"/><path d="M-8 0H8M0 -8V8" stroke="#3a74c4" strokeWidth="4.500" strokeLinecap="round"/></>}
  {c&&<>{at==='fix'&&<><Box w={14} h={24} x={-46} y={2} c={['#8fb4de','#5f8fc4','#3f6797']}/><Box w={14} h={24} x={46} y={2} c={['#8fb4de','#5f8fc4','#3f6797']}/></>}
  <g transform={`translate(0 ${at==='fix'?-14:12}) scale(1.08)`}><Car source={c.source} bare={at==='fix'}/></g></>}
  {at==='fix'&&<><g className="gx-puff" fill="#fff" stroke="#b6bdcc" strokeWidth="1.500"><circle cx="46" cy="-62" r="8"/><circle cx="57" cy="-74" r="10"/></g><g transform="translate(0 -96)"><g className="gx-bob"><rect x="-21" y="-17" width="42" height="34" rx="12" fill="#fff" stroke={line} strokeWidth="2"/><text y="8" textAnchor="middle" fontSize="22">⚙️</text></g></g><Mechanic x={74} y={22}/></>}
  {at==='dry'&&<><Mechanic x={-72} y={24} c="#ff9ac4"/><g className="gx-puff" fill="#9fdcff" stroke="#62b4f2"><circle cx="-46" cy="-50" r="6"/><circle cx="52" cy="-58" r="8"/><circle cx="62" cy="-34" r="5"/></g><g transform="translate(0 40)"><rect x="-31" y="-12" width="62" height="24" rx="12" fill="#fff" stroke={line} strokeWidth="1.800"/><text y="5.500" textAnchor="middle" fontSize="15" fontWeight="800" fill={line}>{clock(c.until-now)}</text></g></>}
  {at==='done'&&<text className="gx-bob" x="-58" y="-40" fontSize="28" textAnchor="middle">✨</text>}
  </g>})}
 <Tree x={34} y={320} s={1.1}/><g transform="translate(112 312)"><Box w={22} h={34} c={['#f0605a','#d94a45','#b03833']}/><path d="M-15 -14L-7 -10M-15 -23L-7 -19" stroke="#fff" strokeWidth="3"/></g></svg>
}
