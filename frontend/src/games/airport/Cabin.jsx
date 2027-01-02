import React,{useState,useEffect} from 'react'
import {read,save} from '../../storage'
import {line,livery} from './Cover'
import {clock,planeName} from './Scene'
import {plan,draftOf,met,happy,starsOf,limit,judge,fee,hints,wants,faceName,sources,routes,paints} from './rules.mjs'

const draft='airport:draft',left=r=>48+r*60,top=c=>14+c*52+(c>1?24:0),W=54,H=48
// Khoang ghế nhìn từ trên xuống, mũi máy bay ở bên trái. Chạm khách rồi chạm ghế.
export default function Cabin({g,now,busy,finish,later,hear}){
 const shape=draftOf(g),p=plan(shape),plane=g.planes.find(c=>c.id===g.open.id),id=(plane?plane.id:'lane'+g.open.lane)+':'+shape.seed,total=p.rows*4
 const [{put,used,past},set]=useState(()=>{
  try{const v=JSON.parse(read(draft)),on=v.put.filter(s=>s!==null);if(v.id===id&&v.put.length===p.count&&on.every(s=>Number.isInteger(s)&&s>=0&&s<total)&&new Set(on).size===on.length)return {put:v.put,used:Number(v.used)||0,past:[]}}catch{}
  return {put:p.who.map(()=>null),used:0,past:[]}
 })
 const [sel,pick]=useState(()=>Math.max(0,put.indexOf(null))),[tip,point]=useState(null)
 useEffect(()=>save(draft,JSON.stringify({id,put,used})),[put,used])
 const glad=happy(p,put),stars=starsOf(p,put),n=glad.filter(Boolean).length,seated=put.filter(s=>s!==null).length
 const time=limit(p),rest=g.open.at+time-now,fast=g.open.fast&&rest>0,tips=hints(g)-used
 const who=i=>p.who[i]+' '+faceName(p.who[i]),short=w=>wants[w[0]][0]+(w[1]===undefined?'':p.who[w[1]]),say=w=>wants[w[0]][1]+(w[1]===undefined?'':' '+who(w[1]))
 const change=(list,next)=>{
  const after=happy(p,list)
  hear(after.filter(Boolean).length>n?'match':'flip');set({put:list,used,past:[...past,put].slice(-60)});point(null);pick(next)
 }
 const waiting=list=>{const i=list.indexOf(null);return i<0?null:i}
 function tap(seat){
  if(busy)return
  const at=put.indexOf(seat)
  if(sel===null)return at<0?undefined:(hear('flip'),pick(at))
  const list=[...put]
  if(at===sel){list[sel]=null;return change(list,sel)}
  // Khách còn đứng chờ không giành ghế của người khác, trừ khi làm theo gợi ý.
  if(at>=0&&put[sel]===null&&!(tip?.i===sel&&tip.seat===seat)){hear('flip');return pick(at)}
  if(at>=0)list[at]=put[sel]
  list[sel]=seat
  change(list,put[sel]===null?waiting(list):null)
 }
 // Chỉ chỗ cho một khách chưa vui theo cách xếp mẫu.
 function help(){
  const wrong=p.who.map((_,i)=>i).filter(i=>put[i]!==p.sol[i]),i=wrong.find(i=>put[i]===null)??wrong.find(i=>!glad[i])??wrong[0]
  if(i===undefined)return
  hear('flip');pick(i);point({i,seat:p.sol[i]});set({put,used:used+1,past})
 }
 // Điện thoại chỉ hiện từng nhóm năm khách đang chờ để khoang ghế đủ to.
 const queue=put.flatMap((s,i)=>s===null?[i]:[]),many=innerWidth<900&&queue.length>6,from=many?Math.floor(Math.max(0,queue.indexOf(sel))/5)*5:0,show=many?queue.slice(from,from+5):queue
 const width=left(p.rows)+34,height=top(4)+10,friends=sel===null?[]:p.wishes[sel].filter(w=>w[1]!==undefined).map(w=>w[1])
 const tone=plane?livery[plane.source]:paints[g.lanes[g.open.lane].paint].slice(1)
 const name=plane?sources[plane.source][0]+' '+planeName(plane):routes[g.open.lane][0]+' Khai trương đường bay '+routes[g.open.lane][1]
 const body=`M44 4H${width-30}Q${width-4} 6 ${width-4} ${height/2}T${width-30} ${height-4}H44Q4 ${height-10} 4 ${height/2}T44 4Z`
 return <div className="ap-plan">
 <div className="ap-row"><div><b>{name}</b><small>😊 {n}/{p.count} khách vui · mọi khách đều vui thì được ⭐⭐⭐</small></div><button disabled={busy} onClick={later}>Để sau</button></div>
 {g.open.fast&&<div className="ap-time"><progress aria-label="Thời gian còn lại" value={Math.max(0,rest)} max={time}/><b>{rest>0?'⏱ '+clock(rest):'Hết giờ, vẫn làm tiếp được'}</b></div>}
 <div className="ap-desk"><svg className="ap-cabin" style={{'--r':width/height}} viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Khoang ghế">
 <path d={body} transform="translate(0 3)" fill={tone[1]}/><path d={body} fill="#fffaf0" stroke={tone[0]} strokeWidth="6"/>
 <rect x="40" y={top(1)+H+4} width={width-66} height="20" rx="8" fill={tone[0]} opacity=".35"/><text x={(40+width-26)/2} y={top(1)+H+18.500} textAnchor="middle" fontSize="11" fontWeight="700" fill="#4a5268">🚶 lối đi</text>
 <g fontSize="11" fontWeight="700" fill="#4a5268" textAnchor="middle"><text transform={`translate(24 ${height/2}) rotate(-90)`}>⏪ hàng đầu</text><text transform={`translate(${width-24} ${height/2}) rotate(90)`}>⏩ hàng cuối</text></g>
 {Array.from({length:p.rows},(_,r)=>[0,height-8].map(y=><rect key={r+':'+y} x={left(r)+12} y={y} width="30" height="8" rx="4" fill="#8fd6fb" stroke={line} strokeWidth="1.200"/>))}
 {Array.from({length:total},(_,s)=>{const r=s>>2,c=s%4,i=put.indexOf(s),x=left(r),y=top(c),on=i>=0,friend=on&&friends.includes(i)
 return <g key={s} className="ap-seat" role="button" tabIndex="0" aria-label={'Ghế hàng '+(r+1)+(c===0||c===3?' cửa sổ':' lối đi')+(c<2?' phía trên':' phía dưới')+(on?', '+faceName(p.who[i])+(glad[i]?' đang vui':' chưa vui'):', trống')} aria-pressed={on&&i===sel} onClick={()=>tap(s)} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();tap(s)}}}>
 <rect x={x} y={y+3} width={W} height={H-3} rx="11" fill="#8a97ad"/><rect className="ap-face" x={x} y={y} width={W} height={H-3} rx="11" fill={on?glad[i]?'#d3f3c4':'#ffe1cf':'#dbe7f5'} stroke={on&&i===sel?'#1d6f80':friend?'#e0467c':on?glad[i]?'#5a9c3f':'#d97a3c':'#a9b7cc'} strokeWidth={on&&i===sel?4:friend?3:1.600} strokeDasharray={friend&&i!==sel?'5 3':undefined}/>
 <rect x={x+W-9} y={y+4} width="6" height={H-11} rx="3" fill={on?'#ffffff90':'#b9c8dc'}/>
 {on&&<><text x={x+22} y={y+24} textAnchor="middle" fontSize="21">{p.who[i]}</text><text x={x+25} y={y+40} textAnchor="middle" fontSize="11.500">{p.wishes[i].map(short).join('')}</text><circle cx={x+40} cy={y+10} r="6.500" fill={glad[i]?'#3f8f34':'#c2571a'}/><path d={glad[i]?`M${x+37} ${y+10}l2.200 2.400 4 -4.600`:`M${x+37.500} ${y+7.500}l5 5m0 -5l-5 5`} fill="none" stroke="#fff" strokeWidth="1.800" strokeLinecap="round"/></>}
 {tip?.seat===s&&<rect className="ap-hint" x={x-2} y={y-2} width={W+4} height={H+1} rx="12" fill="#ff8a3d33" stroke="#e85d04" strokeWidth="3.500" strokeDasharray="7 4" pointerEvents="none"/>}</g>})}
 </svg>
 <div className="ap-side"><div className="ap-tray" role="group" aria-label="Khách đang chờ">{show.map(i=><button key={i} aria-pressed={i===sel} aria-label={faceName(p.who[i])+', muốn '+p.wishes[i].map(say).join(' và ')} onClick={()=>{hear('flip');point(null);pick(i===sel?null:i)}}><span>{p.who[i]}</span><small>{p.wishes[i].map(short).join('')}</small></button>)}{many&&<button aria-label={'Nhóm khách tiếp theo, tất cả '+queue.length+' khách đang chờ'} onClick={()=>{hear('flip');point(null);pick(queue[from+5]??queue[0])}}><span>▶</span><small>{queue.length} chờ</small></button>}{seated===p.count&&<p>Mọi khách đã có chỗ. Chạm hai khách để đổi chỗ cho nhau.</p>}</div>
 <p className="ap-note" role="status">{sel===null?stars===3?'Hoàn hảo! Ai cũng vui.':'Chạm một khách để xem điều ước và đổi chỗ.':<span><b>{who(sel)}</b> muốn {p.wishes[sel].map((w,k)=><span key={k}>{k>0&&' và '}{say(w)}{put[sel]!==null&&(met(p,put,w,sel)?' ✅':' ❌')}</span>)}.{tip?' Mời vào ghế viền cam.':put[sel]===null?' Chạm một ghế trống.':''}</span>}</p>
 <div className="ap-tools"><button disabled={busy||!past.length} onClick={()=>{hear('flip');point(null);set({put:past.at(-1),used,past:past.slice(0,-1)});pick(waiting(past.at(-1)))}}>↩ Lùi</button><button disabled={busy||!seated} onClick={()=>change(p.who.map(()=>null),0)}>🔄 Gỡ hết</button>
 <button aria-label={'Gợi ý, còn '+Math.max(0,tips)+' lần'} disabled={busy||tips<=0||n===p.count} onClick={help}>💡 Gợi ý {Math.max(0,tips)}</button></div>
 <button className="primary" disabled={busy||!stars} onClick={()=>{judge(shape,put);finish(put)}}>{stars?'⭐'.repeat(stars)+(plane?' Cất cánh · khách trả '+fee(g,plane,stars,fast)+' xu':' Chốt chỗ ngồi'):seated<p.count?'Còn '+(p.count-seated)+' khách chưa có chỗ':'Nhiều khách chưa vui'}</button></div></div></div>
}
