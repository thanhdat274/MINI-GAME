import React from 'react'
import {Bin,Press,Truck} from './Cover'
import {greens,garden,bins,machines,level,trend} from './rules.mjs'

const line='#4b3a3d'
// Chạm được bằng chuột, tay và bàn phím.
const tap=(label,go)=>({role:'button',tabIndex:0,'aria-label':label,className:'rc-tap',onClick:go,onKeyDown:e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();go()}}})
export const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
// Đồ trang trí làm từ rác, chân đặt ở gốc tọa độ.
export function Deco({k}){
 return <g stroke={line} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
 {k!==7&&k!==4&&<ellipse cx="3" rx="26" ry="6" fill="#2f6b3a44" stroke="none"/>}
 {k===0&&[-17,1,19].map((x,n)=><g key={x} transform={`translate(${x} ${n%2?3:0})`}><path d="M0 -16V-30" stroke="#3f8f4b" strokeWidth="3.500"/><path d="M-7 -40Q-7 -30 0 -29T7 -40L3 -36L0 -42L-3 -36Z" fill={['#ff7d9c','#ffd34f','#b18af0'][n]}/><path d="M-7 -17H7V0H-7Z" fill={['#a9d7ee','#ff9a6b','#c3cbd6'][n]}/><path d="M-7 -11H7M-7 -6H7" strokeWidth="1"/></g>)}
 {k===1&&<><path d="M-24 0V-14M22 0V-14" strokeWidth="5"/><path d="M-28 -38H28V-30H-28ZM-28 -27H28V-20H-28Z" fill="#e0a566"/><path d="M-30 -16L-24 -21H32L28 -16Z" fill="#ffd9a1"/><path d="M-30 -16H28V-10H-30Z" fill="#b97a4b"/></>}
 {k===2&&<><path d="M-28 0L-20 -58H20L28 0" fill="none" stroke="#a9714d" strokeWidth="6"/><g className="rc-swing"><path d="M-8 -56V-26M8 -56V-26" strokeWidth="2.500"/><ellipse cy="-18" rx="17" ry="12" fill="#4a4a58"/><ellipse cy="-20" rx="8" ry="5" fill="#8bcf74"/></g></>}
 {k===3&&<><path d="M0 0V-32" stroke="#a9714d" strokeWidth="6"/><path d="M-16 -32H16V-56H-16Z" fill="#9fd6f7"/><path d="M-22 -54L0 -74L22 -54Z" fill="#ff8a5c"/><circle cy="-45" r="6" fill="#4b3a3d"/><path d="M16 -60q0 -9 9 -8q8 0 8 8l5 1l-5 3q-2 6 -9 5q-7 -1 -8 -9Z" fill="#ffe06b"/><circle cx="27" cy="-63" r="1.500" fill={line} stroke="none"/></>}
 {k===4&&<><ellipse cy="-4" rx="44" ry="17" fill="#e8d5a9"/><ellipse cy="-6" rx="37" ry="12" fill="#67cbe8"/><path d="M-22 -8q9 -8 17 0q-8 7 -17 0l-6 -5v10Z" fill="#ff8a5c" strokeWidth="1.500"/><path d="M8 -4q7 -6 13 0q-6 5 -13 0l-5 -4v8Z" fill="#ffd34f" strokeWidth="1.500"/></>}
 {k===5&&<><path d="M-18 0V-34M20 0V-34" strokeWidth="5" stroke="#8a97a5"/><path d="M-34 -34L-18 -58H34L26 -34Z" fill="#3d6fa8"/><path d="M-26 -46H30M-14 -34L-2 -58M6 -34L16 -58" stroke="#bfe3ff" strokeWidth="1.800"/></>}
 {k===6&&<><path d="M-15 0L-9 -52H9L15 0Z" fill="#fff6e8"/><path d="M9 -52L15 0H7L3 -52Z" fill="#e0cdb0" stroke="none"/><path d="M-12 -50Q0 -70 12 -50Z" fill="#ff7d6b"/><g transform="translate(0 -52)"><g className="rc-gear">{[0,90,180,270].map(a=><path key={a} transform={`rotate(${a})`} d="M-2 0L-6 -32H5L2 0Z" fill="#bfe8ff"/>)}</g><circle r="4" fill="#ffd34f"/></g><path d="M-5 0V-14Q0 -20 5 -14V0Z" fill="#a9714d"/></>}
 {k===7&&<g fill="none" strokeWidth="7">{['#ff7d6b','#ffc247','#8fce5f','#54a9e8','#b18af0'].map((c,n)=><path key={c} d={`M${-66+n*7} 0A${66-n*7} ${66-n*7} 0 0 1 ${66-n*7} 0`} stroke={c}/>)}</g>}
 </g>
}
const Sky=({h})=><><rect width="600" height={h} fill="#c9f0fb"/><circle cx="546" cy="44" r="25" fill="#ffe06b"/><g fill="#fff"><path className="rc-cloud" d="M70 50q10 -20 30 -10q20 -18 34 6q24 2 14 20H74q-18 -4 -4 -16Z"/><path className="rc-cloud" d="M390 34q8 -15 23 -8q15 -13 26 5q18 2 10 15H393q-13 -3 -3 -12Z"/></g></>
export default function Scene({g,now,total,pick,gather,work,stall}){
 const n=machines(g),open=bins.flatMap((_,k)=>k<6&&bins[k][4]<=level(g)?[k]:[]),hot=trend(now)
 return <svg className="rc-scene" viewBox="0 0 600 400" role="group" aria-label="Sân nhà máy tái chế">
 <Sky h={400}/>
 <path d="M0 150Q120 88 250 136T600 108V400H0Z" fill="#b5e59a"/><path d="M0 208Q300 176 600 204V400H0Z" fill="#93d47b"/>
 {g.garden.includes(7)&&<g transform="translate(470 172) scale(1.5)"><Deco k={7}/></g>}
 {/* Nhà máy mái xanh */}
 <g stroke={line} strokeWidth="2.500" strokeLinejoin="round">
 <path d="M58 96V40H84V86" fill="#ffb08a"/><path d="M54 40H88V48H54Z" fill="#fff"/>
 <path d="M312 110L350 84V212L312 236Z" fill="#e0b98a"/><path d="M36 110H312V236H36Z" fill="#fff1d6"/>
 <path d="M22 112L64 76H362L324 112Z" fill="#6fce7c"/><path d="M324 112L362 76V86L324 122Z" fill="#37904f"/><path d="M22 112H324V122H22Z" fill="#4fae63"/>
 <path d="M52 236V166H120V236Z" fill="#8aa0ad"/><path d="M52 180H120M52 194H120M52 208H120M52 222H120" strokeWidth="1.800"/>
 {[148,206,264].map(x=><g key={x}><rect x={x} y="150" width="36" height="34" rx="6" fill="#bdeaf7"/><path d={`M${x+18} 150V184M${x} 167H${x+36}`} strokeWidth="1.800"/></g>)}
 <rect x="120" y="86" width="116" height="42" rx="13" fill="#ffe06b"/></g>
 <text x="178" y="115" textAnchor="middle" fontSize="22" fontWeight="800" fill={line}>♻️ Cấp {level(g)}</text>
 <g className="rc-puff" fill="#8fd17a"><path d="M66 26q-14 -16 4 -24q18 8 4 24Z"/><path d="M84 12q-8 -12 6 -18q12 8 2 18Z"/></g>
 {/* Thùng nguyên liệu đã phân loại */}
 <g {...tap('Xem nguyên liệu và công thức',work)}><rect x="360" y="122" width="236" height="126" fill="transparent"/>
 {open.map((k,i)=>{const x=392+i%3*78,y=160+Math.floor(i/3)*62;return <g key={k}><g transform={`translate(${x} ${y}) scale(.72)`}><Bin k={k}/></g><g><rect x={x+6} y={y-34} width="34" height="21" rx="10" fill="#fff" stroke={line} strokeWidth="2"/><text x={x+23} y={y-18.500} textAnchor="middle" fontSize="14" fontWeight="800" fill={line}>{g.raw[k]}</text></g></g>})}</g>
 <path d="M0 262H600V400H0Z" fill="#e6d3ae"/><path d="M0 262H600V270H0Z" fill="#f8ead0"/><path d="M0 372H600V400H0Z" fill="#8bcf74"/>
 {/* Máy tái chế */}
 {Array.from({length:n},(_,k)=>{
  const v=g.lines[k],done=v&&v.until<=now,x=[[176],[110,250],[76,184,292]][n-1][k]
  const text=!v?'Máy đang rảnh, chọn công thức':done?'Lấy '+v.count+' '+greens[v.k][1].toLowerCase():'Máy đang làm '+greens[v.k][1].toLowerCase()
  return <g key={k} {...tap(text,()=>done?gather(v):work())} transform={`translate(${x} 348) scale(${n===3?.9:1.06})`}>
  <rect x="-52" y="-128" width="116" height="134" fill="transparent"/>
  <Press c={[['#7fd48b','#3f9a57'],['#7cc4e8','#3c7ea6'],['#ffb08a','#c96b45']][k]} run={!!v&&!done}/>
  {v&&<g transform="translate(-4 -116)"><rect x="-40" y="-15" width="80" height="28" rx="14" fill={done?'#ffe06b':'#fff'} stroke={line} strokeWidth="2"/><text y="5" textAnchor="middle" fontSize="15" fontWeight="800" fill={line}>{done?greens[v.k][0]+' Xong':clock(v.until-now)}</text></g>}
  </g>
 })}
 {/* Xe gom rác, số chuyến đang chờ ở các trò */}
 <g {...tap(total?'Gom rác, '+total+' chuyến đang chờ':'Gom rác ở khu phố',pick)} transform="translate(462 356) scale(1.12)">
 <rect x="-64" y="-80" width="130" height="90" fill="transparent"/><g className="rc-bob"><Truck load={Math.min(3,total)}/></g>
 {total>0&&<g transform="translate(-44 -84)"><rect x="-17" y="-13" width="34" height="25" rx="12" fill="#ff6b5e" stroke="#fff" strokeWidth="2"/><text y="5" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">{total}</text></g>}
 </g>
 {/* Bảng món đang được ưa chuộng */}
 <g {...tap('Món đang được giá: '+greens[hot][1],stall)}><path d="M562 300V372" stroke="#a9714d" strokeWidth="7"/><rect x="528" y="268" width="66" height="50" rx="10" fill="#fff8e6" stroke={line} strokeWidth="2.500"/><text x="561" y="292" textAnchor="middle" fontSize="20">{greens[hot][0]}</text><text x="561" y="311" textAnchor="middle" fontSize="13.500" fontWeight="800" fill="#c2412d">🔥 +40%</text></g>
 {[[0,34,394],[1,118,396],[2,204,396],[3,284,396],[4,358,396],[5,436,397],[6,520,397]].map(([k,x,y])=>g.garden.includes(k)&&<g key={k} transform={`translate(${x} ${y}) scale(.62)`}><Deco k={k}/></g>)}
 </svg>
}
// Vườn xanh, món chưa có hiện mờ.
export function Garden({g}){
 const spot=[[74,176],[168,222],[282,178],[388,216],[116,246],[478,168],[552,218],[300,128]]
 return <svg className="rc-garden" viewBox="0 0 600 264" role="img" aria-label={'Vườn xanh có '+g.garden.length+' trên '+garden.length+' món'}>
 <Sky h={264}/><path d="M0 130Q150 92 300 118T600 104V264H0Z" fill="#b5e59a"/><path d="M0 172Q300 142 600 168V264H0Z" fill="#93d47b"/>
 <path d="M250 264Q262 206 330 190T420 150" fill="none" stroke="#f2e2bd" strokeWidth="20" strokeLinecap="round"/>
 {[7,0,1,2,3,4,5,6].map(k=><g key={k} transform={`translate(${spot[k]}) scale(${k===7?1.5:1.08})`} opacity={g.garden.includes(k)?1:.16}><Deco k={k}/></g>)}
 </svg>
}
