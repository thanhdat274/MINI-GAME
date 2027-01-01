import React from 'react'
import {Building,Crane,Tree,Worker,Box,line} from './Cover'
import {phase,yards,sources,sizes} from './rules.mjs'

export const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
export const siteName=s=>sources[s.source][4]+' · cỡ '+sizes[s.size][0].toLowerCase()
export const steps={base:'Đang làm móng',plan:'Chờ bạn dựng khối',trim:'Đang sơn và lợp mái',done:'Xong, chờ bàn giao'}
const spots=[[196,166],[430,166],[312,262],[546,262]]
const ground='M-92 0L0 46L92 0L0 -46Z'
// Bãi công trường. Chạm lô đất để làm việc tiếp theo của lô đó.
export default function Scene({g,now,work,take}){
 const tap=(go,name)=>({role:'button',tabIndex:0,'aria-label':name,className:'cx-tap',onClick:go,onKeyDown:e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();go()}}})
 return <svg className="cx-scene" viewBox="0 0 660 330" role="group" aria-label="Bãi công trường">
 <rect width="660" height="330" fill="#cfe9fb"/><circle cx="592" cy="42" r="24" fill="#ffdc5a"/>
 <g className="cx-cloud" fill="#fff"><path d="M330 44q10 -18 32 -7q18 -14 34 5q22 2 14 20H334q-18 -4 -4 -18Z"/></g>
 <path d="M0 110Q160 66 330 98T660 88V330H0Z" fill="#b5e39b"/><path d="M0 128L330 84L660 128V330H0Z" fill="#9ad481"/>
 <path d="M0 236L120 176L660 330H0Z" fill="#e4c48d" opacity=".55"/>
 <g transform="translate(64 232) scale(1.12)"><Crane/></g>
 {spots.map(([x,y],k)=>{
  const s=g.sites[k],at=s&&phase(s,now)
  if(k>=yards(g))return <g key={k} transform={`translate(${x} ${y})`}><path d={ground} fill="#86c46e" stroke="#6ba65a" strokeWidth="2"/><Tree x={-34} y={4}/><Tree x={30} y={-6} s={.8}/><text y="10" textAnchor="middle" fontSize="24">🔒</text></g>
  const name=s?siteName(s)+', '+steps[at].toLowerCase():'Lô đất trống '+(k+1)
  return <g key={k} {...tap(()=>s?work(s,at):take(),name)} transform={`translate(${x} ${y})`}>
  <path d={ground} transform="translate(0 8)" fill="#b58a55"/><path d={ground} fill={at==='done'?'#a8dc90':'#efd3a0'} stroke="#b58a55" strokeWidth="2"/>
  {!s&&<><path d="M-60 0L0 30L60 0L0 -30Z" fill="none" stroke="#b58a55" strokeWidth="2.500" strokeDasharray="8 7"/><circle r="18" fill="#fff" stroke={line} strokeWidth="2"/><path d="M-8 0H8M0 -8V8" stroke="#e0702a" strokeWidth="4.500" strokeLinecap="round"/></>}
  {at==='base'&&<><path d="M-50 0L0 25L50 0L0 -25Z" fill="#a87b4a"/><path d="M-50 0L0 -25L50 0L44 3L0 -18L-44 3Z" fill="#7f5a34"/><Worker x={-14} y={6}/><Worker x={20} y={10}/></>}
  {at==='plan'&&<><Box w={46} h={9} c={['#dfe5ee','#c3ccd8','#98a4b8']}/><g transform="translate(0 -30)"><g className="cx-bob"><rect x="-31" y="-21" width="62" height="42" rx="6" fill="#3d7edb" stroke={line} strokeWidth="2"/><path d="M-22 12V-4H-8V-13H7V4H21V12Z" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinejoin="round"/></g></g></>}
  {(at==='trim'||at==='done')&&<Building source={s.source} size={s.size} bare={at==='trim'}/>}
  {at==='trim'&&<Worker x={62} y={14}/>}
  {at==='done'&&<text className="cx-bob" x="56" y="-28" fontSize="28" textAnchor="middle">🎉</text>}
  {(at==='base'||at==='trim')&&<g transform="translate(0 46)"><rect x="-31" y="-12" width="62" height="24" rx="12" fill="#fff" stroke={line} strokeWidth="1.800"/><text y="5.500" textAnchor="middle" fontSize="15" fontWeight="800" fill={line}>{clock(s.until-now)}</text></g>}
  </g>})}
 <Tree x={612} y={176}/><Tree x={30} y={300} s={1.1}/><Tree x={150} y={312} s={.9}/></svg>
}
