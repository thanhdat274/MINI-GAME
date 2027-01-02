import React from 'react'
import {Item,Bench,Maker,Planks,coats,line} from './Cover'
import {phase,bays,sources,sizes} from './rules.mjs'

export const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600);return (h?h+':'+String(Math.floor(s/60)%60).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0')}
export const jobName=c=>sources[c.source][4]+' · bộ '+sizes[c.size][0].toLowerCase()
export const steps={saw:'Chờ bạn xẻ gỗ',dry:'Đang khô sơn',done:'Đã xong, chờ giao khách'}
const spots=[[152,204],[420,204],[286,284],[552,284]],pad='M-92 0L0 42L92 0L0 -42Z',grow=[.92,1.04,1.16]
const makers=[['beaver','#62b4f2'],['cat','#ffd24a'],['rabbit','#5fcfa4'],['bear','#f0605a']]
const Bubble=({icon})=><g transform="translate(20 -84)"><g className="fu-bob"><rect x="-21" y="-17" width="42" height="34" rx="12" fill="#fff" stroke={line} strokeWidth="2"/><text y="8" textAnchor="middle" fontSize="22">{icon}</text></g></g>
// Xưởng mộc nhìn 2.5D. Chạm một bàn để làm việc tiếp theo.
export default function Scene({g,now,work,take}){
 const tap=(go,name)=>({role:'button',tabIndex:0,'aria-label':name,className:'fu-tap',onClick:go,onKeyDown:e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();go()}}})
 return <svg className="fu-scene" viewBox="0 0 660 340" role="group" aria-label="Xưởng nội thất">
 <rect width="660" height="340" fill="#ffe9c6"/><path d="M0 32H660M0 64H660M0 96H660M0 128H660" stroke="#f3d5a4" strokeWidth="2.500"/>
 <g stroke={line} strokeWidth="2" strokeLinejoin="round"><path d="M36 20H150V98H36Z" fill="#bfe8ff"/><path d="M36 76Q70 58 100 72T150 68V98H36Z" fill="#a9de8f"/><path d="M93 20V98M36 58H150" fill="none" stroke="#fff" strokeWidth="5"/><path d="M36 20H150V98H36Z" fill="none"/><path d="M28 98H158V107H28Z" fill="#fff"/>
 <path d="M510 20H624V98H510Z" fill="#bfe8ff"/><path d="M567 20V98M510 58H624" fill="none" stroke="#fff" strokeWidth="5"/><path d="M510 20H624V98H510Z" fill="none"/><path d="M502 98H632V107H502Z" fill="#fff"/>
 <path d="M190 16H336V100H190Z" fill="#c98a4b"/><path d="M360 24H476V34H360ZM360 66H476V76H360Z" fill="#d99f5e"/></g>
 <g fontSize="28" textAnchor="middle"><text x="216" y="52">🔨</text><text x="262" y="52">🪚</text><text x="308" y="52">📐</text><text x="238" y="90">🔧</text><text x="286" y="90">🪛</text><text x="384" y="62">🎨</text><text x="420" y="62">🪣</text><text x="454" y="62">🖌️</text><text x="380" y="22" fontSize="20">🪴</text><text x="450" y="22" fontSize="20">🏺</text></g>
 <path d="M0 158L330 126L660 158V340H0Z" fill="#dba765"/><path d="M0 206L420 135M0 262L530 146M0 322L640 156M120 340L660 210M330 340L660 268M240 135L660 232M130 146L660 290M20 156L560 340M0 196L380 340M0 258L200 340" stroke="#c48d4c" strokeWidth="1.800" fill="none"/>
 <Planks x={60} y={168}/><g transform="translate(590 176) scale(.8)"><Item kind="shelf" c={coats.energy}/></g>
 {spots.map(([x,y],k)=>{
  const c=g.jobs[k],at=c&&phase(c,now),[pet,apron]=makers[k]
  if(k>=bays(g))return <g key={k} transform={`translate(${x} ${y})`}><path d={pad} fill="#e9c795" stroke="#b98a50" strokeWidth="2" strokeDasharray="8 6"/><g transform="translate(-34 -2) scale(.72)"><Planks x={0} y={0}/></g><text x="24" y="12" textAnchor="middle" fontSize="26">🔒</text></g>
  return <g key={k} {...tap(()=>c?work(c,at):take(),c?jobName(c)+', '+steps[at].toLowerCase():'Bàn trống '+(k+1))}>
  <g transform={`translate(${x} ${y})`}><path d={pad} transform="translate(0 6)" fill="#8f5f31"/><path d={pad} fill={at==='done'?'#c5ecb3':at==='saw'?'#ffe9b0':at==='dry'?'#d9ecfb':'#fff6e6'} stroke="#8f5f31" strokeWidth="2"/>
  {!c&&<><circle r="18" fill="#fff" stroke={line} strokeWidth="2"/><path d="M-8 0H8M0 -8V8" stroke="#c07a34" strokeWidth="4.500" strokeLinecap="round"/></>}
  {at==='saw'&&<><g transform="translate(-4 4)"><Bench/></g><Maker x={66} y={10} kind={pet} c={apron}/><Bubble icon={sources[c.source][0]}/></>}
  {(at==='dry'||at==='done')&&<g transform={`translate(-4 10) scale(${grow[c.size]})`}><Item kind={sources[c.source][6]} c={coats[c.source]} mark={c.stars===3?'⭐':''}/></g>}
  {at==='done'&&<Bubble icon="🪙"/>}
  {at==='dry'&&<g transform="translate(0 25)"><rect x="-38" y="-11" width="76" height="24" rx="12" fill="#fff" stroke={line} strokeWidth="1.800"/><text y="6.500" textAnchor="middle" fontSize="15" fontWeight="800" fill={line}>🎨 {clock(c.until-now)}</text></g>}</g>
  </g>})}
 <Maker x={36} y={322} kind="bear" c="#a98bea" s={1.05}/></svg>
}
