import React,{useState,useEffect,useRef} from 'react'
import {read,save} from '../../storage'
import {line,gearPath} from './Cover'
import {clock,carName} from './Scene'
import {plan,draftOf,radii,teeth,wheels,blocked,turn,starsOf,limit,judge,fee,hints,ends,sources,classics} from './rules.mjs'

const draft='garage:draft',names=['nhỏ','vừa','lớn'],tones=[['#ffd24a','#c98f12'],['#ff9d6b','#c75f2c'],['#8cc4f5','#3f7fbf']]
const paths=radii.map((r,k)=>gearPath(r,teeth[k]))
// Góc lúc đầu của từng bánh để răng của hai bánh kề nhau khớp đúng vào khe.
function angles({all,from,line:order}){
 const a=all.map(()=>0)
 for(const i of order){
  const k=from[i]
  if(k<0)continue
  const b=all[i],o=all[k],to=Math.atan2(b.y-o.y,b.x-o.x),f=(to-a[k])*teeth[o.s]/2/Math.PI%1
  a[i]=to+Math.PI-(.5-f)*2*Math.PI/teeth[b.s]
 }
 return a
}
export default function Gearbox({g,now,busy,finish,later,hear}){
 const shape=draftOf(g),p=plan(shape),car=g.cars.find(c=>c.id===g.open.id),id=(car?car.id:'old'+g.open.old)+':'+shape.seed
 const [{put,used,past},set]=useState(()=>{
  try{const v=JSON.parse(read(draft));if(v.id===id&&Array.isArray(v.put)&&v.put.every(o=>p.pegs[o.peg]&&paths[o.s])&&paths.every((_,s)=>v.put.filter(o=>o.s===s).length<=p.tray[s])&&v.put.every(o=>!blocked(p,v.put,o.peg,o.s)))return {put:v.put,used:Number(v.used)||0,past:[]}}catch{}
  return {put:[],used:0,past:[]}
 })
 const left=p.tray.map((n,s)=>n-put.filter(v=>v.s===s).length)
 const [size,pick]=useState(()=>Math.max(0,left.findIndex(n=>n))),[tip,point]=useState(null),[oops,say]=useState('')
 useEffect(()=>save(draft,JSON.stringify({id,put,used})),[put,used])
 const t=turn(p,put),stars=starsOf(p,t),base=angles(t),spots=useRef([]),clockwise=useRef(0)
 const time=limit(p),rest=g.open.at+time-now,fast=g.open.fast&&rest>0,tips=hints(g)-used
 const pose=(v,k,at)=>`translate(${v.x} ${v.y}) rotate(${(base[k]*180/Math.PI+(t.jam?0:t.spin[k]*at/radii[v.s]))%360})`
 // Bánh răng quay liên tục bằng cách đổi thẳng thuộc tính, không vẽ lại cả bảng.
 useEffect(()=>{
  if(t.jam||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  let frame,last=performance.now()
  const run=n=>{clockwise.current+=Math.min(60,n-last)*.055;last=n;t.all.forEach((v,k)=>spots.current[k]?.setAttribute('transform',pose(v,k,clockwise.current)));frame=requestAnimationFrame(run)}
  frame=requestAnimationFrame(run)
  return ()=>cancelAnimationFrame(frame)
 },[put])
 const change=(list,keep)=>{set({put:list,used,past:keep||[...past,put].slice(-60)});say('')}
 function tap(peg){
  if(busy)return
  const have=put.find(v=>v.peg===peg)
  if(have){hear('flip');pick(have.s);return change(put.filter(v=>v!==have))}
  if(!left[size])return say('Hết bánh '+names[size]+' rồi, chọn cỡ khác nhé.')
  if(blocked(p,put,peg,size))return say('Chỗ này vướng bánh răng bên cạnh, thử cỡ nhỏ hơn.')
  const list=[...put,{peg,s:size}]
  hear(starsOf(p,turn(p,list))>stars?'match':'flip')
  if(tip?.peg===peg&&tip.s===size)point(null)
  change(list)
  if(left[size]===1){const s=left.findIndex((n,k)=>n-(k===size));if(s>=0)pick(s)}
 }
 // Chỉ một bánh theo lời giải mẫu, lần lượt từ động cơ đi ra.
 function help(){
  const v=p.sol.find(o=>!put.some(q=>q.peg===o.peg&&q.s===o.s))
  if(!v)return
  hear('flip');point(v);pick(v.s);say('');set({put,used:used+1,past})
 }
 const note=oops||(t.jam?'Kẹt rồi! Các bánh chạm nhau thành vòng nên không quay được. Bỏ bớt một bánh.':tip?'Đặt bánh '+names[tip.s]+' vào vòng cam'+(blocked(p,put,tip.peg,tip.s)||put.some(v=>v.peg===tip.peg)?', nhớ gỡ bánh đang vướng ở đó.':'.'):t.spin[1]===-p.way?'Bánh xe đang chạy lùi! Đổi đường nối để thêm hoặc bớt một bánh.':put.length?'Nối tiếp bánh răng từ động cơ 🔥 tới bánh xe 🛞.':'Chọn cỡ bánh răng rồi chạm vào trục để lắp. Chạm lần nữa để gỡ.')
 const name=car?sources[car.source][0]+' '+carName(car):'🏁 '+classics[g.open.old][0]
 return <div className="gx-plan">
 <div className="gx-row"><div><b>{name}</b><small>⭐ bánh xe chạy tới · ⭐ quạt mát · ⭐ đèn sáng</small></div><button disabled={busy} onClick={later}>Để sau</button></div>
 {g.open.fast&&<div className="gx-time"><progress aria-label="Thời gian còn lại" value={Math.max(0,rest)} max={time}/><b>{rest>0?'⏱ '+clock(rest):'Hết giờ, vẫn làm tiếp được'}</b></div>}
 <div className="gx-desk"><svg className="gx-board" style={{'--r':p.w/p.h}} viewBox={`-.25 -.25 ${p.w+.5} ${p.h+.5}`} role="group" aria-label="Hộp máy">
 <rect x="-.2" y="-.2" width={p.w+.4} height={p.h+.4} rx=".6" fill="#34405e"/><rect x=".05" y=".05" width={p.w-.1} height={p.h-.1} rx=".45" fill="#e6ecf7"/>
 {p.pegs.map(({x,y},k)=><g key={k}><circle cx={x} cy={y+.06} r=".36" fill="#a9b4ca"/><circle cx={x} cy={y} r=".34" fill="#fff" stroke="#6a7794" strokeWidth=".09"/><circle cx={x} cy={y} r=".11" fill="#6a7794"/></g>)}
 {t.all.map((v,k)=>{const end=k<4,live=t.spin[k]&&!t.jam,[fill,dark]=end?live&&(k!==1||t.spin[1]===p.way)||!k?['#8fdc7a','#3f8f34']:['#cdd3df','#8790a5']:tones[v.s],r=radii[v.s]
 return <g key={end?'e'+k:put[k-4].peg+':'+v.s} className={t.jam&&t.spin[k]?'gx-shake':''}><path d={paths[v.s]} transform={`translate(${v.x+.05} ${v.y+.13}) rotate(${base[k]*180/Math.PI})`} fill="#26364a40"/>
 <g ref={e=>{spots.current[k]=e}} transform={pose(v,k,clockwise.current)}><path d={paths[v.s]} fill={fill} stroke={dark} strokeWidth=".07" strokeLinejoin="round"/>{!end&&Array.from({length:v.s+3},(_,i)=><circle key={i} cx={r*.58*Math.cos(i*2*Math.PI/(v.s+3))} cy={r*.58*Math.sin(i*2*Math.PI/(v.s+3))} r={r*.15} fill="#fff" opacity=".75"/>)}{end&&<path d={`M${r*.55} 0H${r*.78}`} stroke={dark} strokeWidth=".16" strokeLinecap="round"/>}</g>
 {end?<><circle cx={v.x} cy={v.y} r={r*.6} fill={k===3&&live?'#fff2a3':'#fff'} stroke={dark} strokeWidth=".07"/><text x={v.x} y={v.y+r*.27} textAnchor="middle" fontSize={r*.76}>{ends[k][0]}</text></>:<circle cx={v.x} cy={v.y} r=".2" fill="#fff" stroke={dark} strokeWidth=".07"/>}</g>})}
 {(()=>{const v=p.fixed[1],r=radii[v.s]*.79,q=a=>`${v.x+Math.cos(a)*r} ${v.y+Math.sin(a)*r}`,a=p.way>0?-2.3:-.84,b=p.way>0?-.9:-2.24,c=[v.x+Math.cos(b)*r,v.y+Math.sin(b)*r]
 return <g role="img" aria-label={'Bánh xe cần quay '+(p.way>0?'theo':'ngược')+' chiều kim đồng hồ'} stroke="#c2410c" fill="none" strokeWidth=".2" strokeLinecap="round"><path d={`M${q(a)}A${r} ${r} 0 0 ${p.way>0?1:0} ${q(b)}`}/><path transform={`translate(${c}) rotate(${b*180/Math.PI+p.way*90})`} d="M.32 0L-.12 -.3V.3Z" fill="#c2410c" stroke="none"/></g>})()}
 {tip&&<circle className="gx-hint" cx={p.pegs[tip.peg].x} cy={p.pegs[tip.peg].y} r={radii[tip.s]} fill="#ff8a3d33" stroke="#e85d04" strokeWidth=".13" strokeDasharray=".35 .2" pointerEvents="none"/>}
 {p.pegs.map(({x,y},k)=>{const v=put.find(o=>o.peg===k);return <circle key={k} className="gx-peg" cx={x} cy={y} r=".9" fill="transparent" role="button" tabIndex="0" aria-label={'Trục '+(k+1)+(v?', đang lắp bánh '+names[v.s]:', trống')} onClick={()=>tap(k)} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();tap(k)}}}/>})}
 </svg>
 <div className="gx-side"><div className="gx-tray" role="group" aria-label="Khay bánh răng">{radii.map((r,s)=><button key={s} aria-pressed={s===size} aria-label={'Bánh '+names[s]+', còn '+left[s]} disabled={!left[s]&&s!==size} onClick={()=>{pick(s);say('')}}>
 <svg viewBox="-2.250 -2.250 4.500 4.500" aria-hidden="true"><path d={paths[s]} fill={tones[s][0]} stroke={tones[s][1]} strokeWidth=".1"/><circle r=".25" fill="#fff"/></svg><b>{names[s]} ×{left[s]}</b></button>)}</div>
 <div className="gx-tools"><button disabled={busy||!past.length} onClick={()=>{hear('flip');change(past.at(-1),past.slice(0,-1))}}>↩ Lùi</button><button disabled={busy||!put.length} onClick={()=>{hear('flip');change([])}}>🔄 Gỡ hết</button>
 <button aria-label={'Gợi ý, còn '+Math.max(0,tips)+' lần'} disabled={busy||tips<=0||p.sol.every(o=>put.some(q=>q.peg===o.peg&&q.s===o.s))} onClick={help}>💡 Gợi ý {Math.max(0,tips)}</button></div>
 <p className="gx-note" role="status">{stars&&!oops?stars===3?'Hoàn hảo! Cả hộp máy đều chạy.':'Xe chạy được rồi! Nối thêm '+[!t.spin[2]&&'quạt 🌀',!t.spin[3]&&'đèn 💡'].filter(Boolean).join(' và ')+' để thêm sao.':note}</p>
 <button className="primary" disabled={busy||!stars} onClick={()=>{judge(shape,put);finish(put)}}>{stars?'⭐'.repeat(stars)+(car?' Đậy nắp máy · trả xe được '+fee(g,car,stars,fast)+' xu':' Đậy nắp máy'):'Chưa nổ máy được'}</button></div></div></div>
}
