import React from 'react'
import {Animal,Garment,Machine} from './Cover'
import {clothes,colors,people,trend,machines} from './rules.mjs'

const line='#4b3a3d'
// Chạm được bằng chuột, tay và bàn phím.
const tap=(label,go)=>({role:'button',tabIndex:0,'aria-label':label,className:'sw-tap',onClick:go,onKeyDown:e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();go()}}})
export const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
export default function Scene({g,guests,now,serve,gather,shop}){
 const hot=trend(now),last=g.history[0],n=guests.length,gap=Math.min(104,560/n)
 return <svg className="sw-scene" viewBox="0 0 600 400" role="group" aria-label="Tiệm may">
 <path d="M0 0H600V210H0Z" fill="#ffd3da"/>
 {Array.from({length:15},(_,i)=><path key={i} d={`M${i*42+12} 0V210`} stroke="#ffdfe3" strokeWidth="14"/>)}
 <path d="M0 200H600V400H0Z" fill="#ecbd8d"/>
 {[238,284,338].map(y=><path key={y} d={`M0 ${y}H600`} stroke="#dba773" strokeWidth="3"/>)}
 <path d="M0 198H600V210H0Z" fill="#fff6e8"/><path d="M0 210H600" stroke="#c98f62" strokeWidth="3"/>
 {/* Tủ kính trưng mẫu đang được ưa chuộng */}
 <g stroke={line} strokeWidth="2.5" strokeLinejoin="round"><path d="M28 34l12 -10H170l-12 10Z" fill="#fff"/><path d="M158 34l12 -10V166l-12 10Z" fill="#c9788f"/><rect x="28" y="34" width="130" height="142" rx="4" fill="#b9ecf7"/></g>
 <path d="M44 160L96 44h24L68 160Z" fill="#fff" opacity=".45"/>
 <g transform="translate(51 52) scale(.44)"><Garment i={hot} color={g.up.window+3}/></g>
 <g stroke={line} strokeWidth="2"><rect x="24" y="160" width="138" height="24" rx="8" fill="#ffe06b"/></g>
 <text x="93" y="177" textAnchor="middle" fontSize="14.500" fontWeight="800" fill={line}>🔥 {clothes[hot][1]} +40%</text>
 {/* Kệ vải */}
 <g stroke={line} strokeWidth="2" strokeLinejoin="round"><path d="M446 40l12 -9H580l-12 9Z" fill="#ffe4bd"/><path d="M568 40l12 -9V180l-12 9Z" fill="#9b6540"/><rect x="446" y="40" width="122" height="149" fill="#c98b5b"/>
 {colors.map(([,a,b],k)=>{const x=454+(k%4)*28,y=54+Math.floor(k/4)*66;return <g key={k}><rect x={x} y={y} width="22" height="42" rx="9" fill={a}/><path d={`M${x+16} ${y+3}v36`} stroke={b} strokeWidth="5"/><circle cx={x+11} cy={y+41} r="8" fill={b}/><circle cx={x+11} cy={y+41} r="3" fill="#fff"/></g>})}
 <path d="M446 110H568" strokeWidth="5"/></g>
 {/* Ma-nơ-canh mặc món vừa may */}
 <g transform="translate(398 210)"><ellipse rx="30" ry="7" fill="#4b3a3d33"/><path d="M0 0V-40M-20 2L0 -12L20 2" stroke={line} strokeWidth="6" strokeLinecap="round" fill="none"/><circle cy="-146" r="13" fill="#f3d3b2" stroke={line} strokeWidth="2"/><g transform="translate(-51 -138) scale(.5)"><Garment i={last?.i??0} color={last?.color??4}/></g></g>
 {/* Máy may hàng loạt */}
 {Array.from({length:machines(g)},(_,k)=>{
  const v=g.lines[k],done=v&&v.until<=now,x=machines(g)===1?268:machines(g)===2?222+k*104:206+k*72
  const text=!v?'Máy đang rảnh':done?'Lấy '+v.count+' '+clothes[v.i][1].toLowerCase():'Máy đang may '+clothes[v.i][1].toLowerCase()
  return <g key={k} {...tap(text,()=>done?gather(v):shop())} transform={`translate(${x} ${k===1&&machines(g)===3?232:206}) scale(${machines(g)===3?.78:.95})`}>
  <rect x="-52" y="-112" width="112" height="120" fill="transparent"/>
  <Machine c={[4,6,5][k]} run={!!v&&!done}/>
  {v&&<g transform="translate(4 -99)"><rect x="-38" y="-15" width="76" height="27" rx="13" fill={done?'#ffe06b':'#fff'} stroke={line} strokeWidth="2"/><text y="5" textAnchor="middle" fontSize="15" fontWeight="800" fill={line}>{done?clothes[v.i][0]+' Xong':clock(v.until-now)}</text></g>}
  </g>
 })}
 <ellipse cx="300" cy="360" rx="286" ry="32" fill="#e8799f"/><ellipse cx="300" cy="355" rx="286" ry="32" fill="#ffb9d0"/><ellipse cx="300" cy="355" rx="266" ry="25" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="9 8"/>
 {guests.map((o,k)=>{
  const x=300+(k-(n-1)/2)*gap,y=364+(k%2?-10:4)
  return <g key={o.seed} {...tap(people[o.who]+' muốn '+clothes[o.i][1].toLowerCase()+' màu '+colors[o.color][0].toLowerCase(),()=>serve(o))} transform={`translate(${x} ${y})`}>
  <rect x={-gap/2} y="-150" width={gap} height="160" fill="transparent"/>
  <g className="sw-bob" style={{animationDelay:-k*.7+'s'}}><Animal who={o.who} color={(o.color+3)%8}/>{o.own&&<text x="22" y="-4" fontSize="22" textAnchor="middle">🛍️</text>}</g>
  <g transform="translate(0 -128)"><path d="M-5 20L2 31L9 20Z" fill="#fff" stroke={line} strokeWidth="2"/><rect x="-27" y="-29" width="54" height="52" rx="16" fill="#fff" stroke={line} strokeWidth="2"/><g transform="translate(-20 -25) scale(.2)"><Garment i={o.i} color={o.color}/></g></g>
  </g>
 })}
 </svg>
}
export function Stage({looks,color}){
 return <svg className="sw-stage" viewBox="0 0 600 250" aria-hidden="true">
 <rect width="600" height="250" fill={colors[color][2]}/>
 <path d="M90 0L10 250H190ZM300 0L210 250H390ZM510 0L410 250H590Z" fill="#fff" opacity=".2"/>
 <path d="M0 0H64Q56 120 20 250H0ZM600 0H536Q544 120 580 250H600Z" fill="#b93d5c"/><path d="M20 0Q24 130 6 250M44 0Q42 120 14 240M580 0Q576 130 594 250M556 0Q558 120 586 240" stroke="#8d2743" strokeWidth="5" fill="none"/>
 <path d="M60 190H540L590 250H10Z" fill="#ffe7bd"/><path d="M60 190H540" stroke="#fff" strokeWidth="5"/>
 {[0,1,2].map(k=>{
  const v=looks[k],x=150+k*150
  return <g key={k} transform={`translate(${x} ${k===1?226:212})`}><ellipse rx="44" ry="9" fill="#4b3a3d33"/>
  {v===undefined?<text y="-54" fontSize="56" textAnchor="middle" fill="#fff" opacity=".7">?</text>:<g className="sw-bob" style={{animationDelay:-k*.5+'s'}}><g transform="translate(0 -96) scale(.95)"><Animal who={k*2+1} color={0}/></g><g transform="translate(-55 -130) scale(.55)"><Garment i={Math.floor(v/8)} color={v%8} face={false}/></g></g>}</g>
 })}
 </svg>
}
