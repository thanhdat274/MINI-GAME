import React,{useState,useEffect,useRef} from 'react'
import {read,save} from '../../storage'
import {Item,coats} from './Cover'
import {clock,jobName} from './Scene'
import {plan,draftOf,right,overlap,starsOf,limit,judge,fee,hints,sources,models,paints} from './rules.mjs'

const draft='furniture:draft',S=50,M=6,same=(a,b)=>a.every((n,k)=>n===b[k])
const span=([a,b],[x,y])=>[Math.min(a,x),Math.min(b,y),Math.abs(a-x)+1,Math.abs(b-y)+1]
// Tấm gỗ kẻ ô. Kéo từ góc này sang góc kia, hoặc chạm hai góc, để xẻ một miếng.
export default function Board({g,now,busy,finish,later,hear}){
 const shape=draftOf(g),p=plan(shape),job=g.jobs.find(c=>c.id===g.open.id),id=(job?job.id:'model'+g.open.model)+':'+shape.seed
 const [{cuts,used,past},set]=useState(()=>{
  try{const v=JSON.parse(read(draft));if(v.id===id){judgeable(p,v.cuts);return {cuts:v.cuts,used:Number(v.used)||0,past:[]}}}catch{}
  return {cuts:[],used:0,past:[]}
 })
 const [from,anchor]=useState(null),[to,aim]=useState(null),[tip,point]=useState(null),drag=useRef(null),svg=useRef(null)
 useEffect(()=>save(draft,JSON.stringify({id,cuts,used})),[cuts,used])
 const n=cuts.filter(r=>right(p,r)).length,stars=starsOf(p,cuts),time=limit(p),rest=g.open.at+time-now,fast=g.open.fast&&rest>0,tips=hints(g)-used
 const view=from&&span(from,to||from),area=view?view[2]*view[3]:0
 const change=(list,more={})=>{set({cuts:list,used,past:[...past,cuts].slice(-60),...more});anchor(null);aim(null);point(null)}
 const put=(r,more)=>{const ok=right(p,r);hear(ok?'match':'flip');change([...cuts.filter(o=>!overlap(o,r)),r],more)}
 const pieceAt=([x,y])=>cuts.find(r=>overlap(r,[x,y,1,1]))
 // Chạm một ô: đang có góc thứ nhất thì xẻ tới ô này, không thì gỡ miếng có sẵn hoặc đặt góc thứ nhất.
 function tap(c){
  if(busy)return
  if(from){if(same(from,c)){anchor(null);aim(null)}else put(span(from,c));return}
  const old=pieceAt(c)
  if(old){hear('flip');change(cuts.filter(r=>r!==old))}else{hear('flip');point(null);anchor(c);aim(c)}
 }
 const cell=e=>{const r=svg.current.getBoundingClientRect(),k=(p.side*S+2*M)/r.width,f=v=>Math.max(0,Math.min(p.side-1,Math.floor((v*k-M)/S)));return [f(e.clientX-r.left),f(e.clientY-r.top)]}
 function down(e){
  if(busy||e.button>0)return
  svg.current.setPointerCapture?.(e.pointerId);drag.current={start:cell(e),moved:false,first:from}
 }
 function move(e){
  const d=drag.current,c=cell(e)
  if(!d){if(from&&e.pointerType==='mouse')aim(c);return}
  if(!d.moved&&same(d.start,c))return
  d.moved=true;anchor(d.start);aim(c)
 }
 function up(e){
  const d=drag.current;drag.current=null
  if(!d)return
  const c=cell(e)
  if(!d.moved)return tap(c)
  if(same(d.start,c)){anchor(null);aim(null)}else put(span(d.start,c))
 }
 function help(){
  const r=p.sol.find(r=>!cuts.some(o=>same(o,r))&&!cuts.some(o=>overlap(o,r)&&right(p,o)))||p.sol.find(r=>!cuts.some(o=>same(o,r)))
  if(!r)return
  put(r,{used:used+1});point(r)
 }
 const side=p.side*S+2*M,model=job?null:models[g.open.model],Piece=({r:[x,y,w,h],...o})=><rect x={M+x*S+3} y={M+y*S+3} width={w*S-6} height={h*S-6} rx="9" {...o}/>
 return <div className="fu-plan">
 <div className="fu-row"><div><b>{job?sources[job.source][0]+' '+jobName(job):model[0]+' '+model[1]}</b><small>🪚 {n}/{p.count} miếng đúng · mỗi miếng chứa một số, bằng số ô của miếng</small></div><button disabled={busy} onClick={later}>Để sau</button></div>
 {g.open.fast&&<div className="fu-time"><progress aria-label="Thời gian còn lại" value={Math.max(0,rest)} max={time}/><b>{rest>0?'⏱ '+clock(rest):'Hết giờ, vẫn làm tiếp được'}</b></div>}
 <div className="fu-desk"><svg ref={svg} className="fu-board" viewBox={`0 0 ${side} ${side}`} role="group" aria-label="Tấm gỗ" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{drag.current=null;anchor(null);aim(null)}}>
 <rect x="1" y="1" width={side-2} height={side-2} rx="12" fill="#f2cf9a" stroke="#8a5527" strokeWidth="3"/>
 <path d={Array.from({length:p.side},(_,k)=>`M${M+4} ${M+k*S+16}q${side/4} 9 ${side/2-10} 0t${side/2-10} 0M${M+4} ${M+k*S+36}q${side/5} -7 ${side/2-10} 0t${side/2-10} 0`).join('')} fill="none" stroke="#dcae6c" strokeWidth="1.500" opacity=".7"/>
 <path d={Array.from({length:p.side-1},(_,k)=>`M${M+(k+1)*S} ${M}V${side-M}M${M} ${M+(k+1)*S}H${side-M}`).join('')} stroke="#a8743c" strokeWidth="1.300" strokeDasharray="4 4"/>
 {cuts.map(r=>{const ok=right(p,r);return <Piece key={r.join()} r={r} fill={ok?'#c9eeb2':'#ffd9bd'} stroke={ok?'#4f9a3a':'#d2691e'} strokeWidth="3.500" strokeDasharray={ok?undefined:'8 5'}/>})}
 {tip&&<Piece r={tip} className="fu-hint" fill="#ffffff55" stroke="#e85d04" strokeWidth="5"/>}
 {view&&<Piece r={view} fill="#62b4f255" stroke="#2f6fb0" strokeWidth="4"/>}
 {p.marks.map(([x,y,v])=><g key={x+':'+y} pointerEvents="none"><circle cx={M+x*S+S/2} cy={M+y*S+S/2} r="16" fill="#fffaf0" stroke="#8a5527" strokeWidth="1.500"/><text x={M+x*S+S/2} y={M+y*S+S/2+7.500} textAnchor="middle" fontSize="21" fontWeight="800" fill="#4a2f16">{v}</text></g>)}
 {Array.from({length:p.side**2},(_,k)=>{const x=k%p.side,y=Math.floor(k/p.side),m=p.marks.find(m=>m[0]===x&&m[1]===y),r=pieceAt([x,y])
 return <rect key={k} className="fu-cell" role="button" tabIndex="0" x={M+x*S} y={M+y*S} width={S} height={S} rx="6" fill="transparent" aria-pressed={!!from&&same(from,[x,y])} aria-label={`Hàng ${y+1} cột ${x+1}${m?', số '+m[2]:''}${r?right(p,r)?', miếng đúng':', miếng chưa đúng':''}`} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();tap([x,y])}}}/>})}
 {view&&area>1&&<g pointerEvents="none" transform={`translate(${M+(view[0]+view[2]/2)*S} ${M+(view[1]+view[3]/2)*S})`}><rect x="-42" y="-15" width="84" height="30" rx="15" fill="#1f4f80"/><text y="6.500" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">{view[2]}×{view[3]} = {area}</text></g>}
 </svg>
 <div className="fu-side"><svg className="fu-art" viewBox="-80 -92 160 130" aria-hidden="true"><Item kind={job?sources[job.source][6]:model[4]} c={job?coats[job.source]:paints[7].slice(1)} bare={stars<3}/></svg>
 <p className="fu-note" role="status">{stars===3?'Hoàn hảo! Miếng nào cũng đúng.':from&&!drag.current?'Chạm ô ở góc đối diện để xẻ.':tip?'Miếng viền cam là gợi ý.':'Kéo từ góc này sang góc kia. Chạm một miếng để gỡ.'}</p>
 <div className="fu-tools"><button disabled={busy||!past.length} onClick={()=>{hear('flip');set({cuts:past.at(-1),used,past:past.slice(0,-1)});anchor(null);point(null)}}>↩ Lùi</button><button disabled={busy||!cuts.length} onClick={()=>{hear('flip');change([])}}>🔄 Gỡ hết</button>
 <button aria-label={'Gợi ý, còn '+Math.max(0,tips)+' lần'} disabled={busy||tips<=0||n===p.count} onClick={help}>💡 Gợi ý {Math.max(0,tips)}</button></div>
 <button className="primary" disabled={busy||!stars} onClick={()=>{judge(shape,cuts);finish(cuts)}}>{stars?'⭐'.repeat(stars)+(job?' Lắp ráp · khách trả '+fee(g,job,stars,fast)+' xu':' Xẻ xong'):'Còn '+(p.count-n)+' miếng chưa đúng'}</button></div></div></div>
}
// Bản nháp hỏng thì bỏ, chưa đủ sao thì vẫn giữ.
function judgeable(p,cuts){
 if(!Array.isArray(cuts)||!cuts.every(r=>Array.isArray(r)&&r.length===4&&r.every(Number.isInteger)&&r[0]>=0&&r[1]>=0&&r[2]>0&&r[3]>0&&r[0]+r[2]<=p.side&&r[1]+r[3]<=p.side)||cuts.some((r,i)=>cuts.some((o,j)=>j<i&&overlap(r,o))))throw Error('Bản nháp hỏng')
}
