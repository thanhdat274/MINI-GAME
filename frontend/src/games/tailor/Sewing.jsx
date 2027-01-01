import React,{useState,useEffect,useRef} from 'react'
import {read,save} from '../../storage'
import {Garment} from './Cover'
import {clock} from './Scene'
import {pattern,undone,advise,limit,clothes,colors,trims,people,quote} from './rules.mjs'

const draft='tailor:draft'
export default function Sewing({g,now,busy,finish,drop,stitch}){
 const job=g.job,{points,edges,dots,least}=pattern(job),id=job.seed+':'+job.at
 const [lines,set]=useState(()=>{
  try{const v=JSON.parse(read(draft));return v.id===id&&Array.isArray(v.lines)?v.lines:[]}catch{return []}
 })
 const [cut,snip]=useState(false),[note,tell]=useState(''),[hint,point]=useState(null),[used,use]=useState(0)
 const svg=useRef(null),drag=useRef(false),live=useRef(null)
 useEffect(()=>save(draft,JSON.stringify({id,lines})),[lines])
 const real=lines.filter(s=>s.length>1),left=undone(edges,real),at=lines.at(-1)?.at(-1)
 const near=q=>[...left.values()].some(e=>e.includes(at)&&e.includes(q)&&q!==at)
 const ways=q=>[...left.values()].filter(e=>e.includes(q)).length
 const done=!left.size,stuck=!done&&at!==undefined&&!ways(at),order=g.orders.find(o=>o.seed===job.order)
 // Còn dở mà kim đã cắt thì chắc chắn cần thêm một đường nữa.
 const count=real.length+Number(!done&&(cut||stuck||at===undefined||lines.at(-1).length===1)),stars=Math.max(1,3-Math.max(0,count-least))
 const rest=job.at+limit(job)-now,tips=1+g.up.cat-used
 function go(q,quiet){
  if(busy||done||q===at&&!cut)return
  const start=at===undefined||cut||stuck||lines.at(-1).length===1&&!near(q)
  if(start){
   if(!ways(q))return quiet||tell('Chấm này đã may xong, chọn chấm khác.')
   set(a=>[...a.filter(s=>s.length>1),[q]])
  }else{
   if(!near(q))return quiet||tell('Chưa có đường may từ kim tới đây.')
   set(a=>[...a.slice(0,-1),[...a.at(-1),q]])
  }
  snip(false);point(null);tell('');stitch()
 }
 function undo(){
  snip(false);point(null);tell('')
  set(a=>{const s=a.at(-1);return !s?a:s.length>2?[...a.slice(0,-1),s.slice(0,-1)]:a.slice(0,-1)})
 }
 // Kéo tay qua chấm nào thì may tới chấm đó.
 live.current=e=>{
  const box=svg.current.getScreenCTM().inverse(),x=e.clientX*box.a+box.e,y=e.clientY*box.d+box.f
  const q=dots.find(k=>Math.hypot(points[k][0]-x,points[k][1]-y)<13)
  if(q!==undefined&&q!==at&&near(q))go(q,true)
 }
 useEffect(()=>{
  const move=e=>drag.current&&live.current(e),stop=()=>{drag.current=false}
  window.addEventListener('pointermove',move);window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop)
  return ()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',stop);window.removeEventListener('pointercancel',stop)}
 },[])
 const goal=order?people[order.who]+' trả '+quote(g,order,{...job,fast:job.fast&&rest>0},stars)+' xu':stars===3||job.fast&&rest>0?'Được 2 món vào tủ':'Được 1 món vào tủ'
 return <div className="sw-sew">
 <div className="sw-row"><div><b>{clothes[job.i][0]} {clothes[job.i][1]} màu {colors[job.color][0].toLowerCase()}</b><small>{trims[job.trim][0]} {trims[job.trim][1]} · {goal}</small></div>
 <strong aria-label={stars+' sao'}>{'⭐'.repeat(stars)+'☆'.repeat(3-stars)}</strong></div>
 {job.fast&&<div className="sw-time"><progress value={Math.max(0,rest)} max={limit(job)}/><b>{rest>0?'⏱ '+clock(rest):'Hết giờ, vẫn may tiếp được'}</b></div>}
 <div className="sw-board">
 <svg ref={svg} viewBox="-14 -2 236 232" role="group" aria-label="Bàn may" strokeLinecap="round">
 <Garment i={job.i} color={job.color} trim={job.trim} plain={!done}/>
 {edges.map(([a,b])=>{
  const sewn=!left.has(a<b?a+'-'+b:b+'-'+a),p={x1:points[a][0],y1:points[a][1],x2:points[b][0],y2:points[b][1]}
  return sewn?<g key={a+'-'+b}><line {...p} stroke="#4b3a3d" strokeWidth="7"/><line {...p} stroke="#fff" strokeWidth="3.500" strokeDasharray="7 5"/></g>
  :<line key={a+'-'+b} {...p} stroke="#4b3a3d" strokeWidth="2.500" strokeDasharray="4 6" opacity=".75"/>
 })}
 {hint&&<line className="sw-hint" x1={points[hint.from][0]} y1={points[hint.from][1]} x2={points[hint.to][0]} y2={points[hint.to][1]} stroke="#ffb300" strokeWidth="8"/>}
 {!done&&dots.map(q=>{
  const on=q===at&&!cut,ok=at===undefined||cut||stuck?ways(q)>0:near(q)
  return <g key={q} className="sw-dot" role="button" tabIndex="0" aria-label={'Chấm '+(q+1)+', còn '+ways(q)+' đường'} data-q={q}
   onPointerDown={e=>{if(e.button)return;drag.current=true;e.currentTarget.releasePointerCapture?.(e.pointerId);go(q)}} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();go(q)}}}>
  <circle cx={points[q][0]} cy={points[q][1]} r="15" fill="transparent"/>
  <circle className={ok&&!on?'sw-open':''} cx={points[q][0]} cy={points[q][1]} r={on?9:ok?8:5.5} fill={on?'#f4645f':ok?'#ffe06b':'#fff'} stroke="#4b3a3d" strokeWidth="2.500"/>
  </g>
 })}
 {!done&&at!==undefined&&!cut&&<g transform={`translate(${points[at][0]} ${points[at][1]})`} pointerEvents="none"><path d="M2 -3L16 -31L20 -29L5 -1Z" fill="#dfe7ee" stroke="#4b3a3d" strokeWidth="1.800"/><circle cx="16.500" cy="-27" r="1.700" fill="#4b3a3d"/></g>}
 </svg></div>
 <p className="sw-note" role="status">{note||(done?'Đẹp quá! Món đồ đã xong.':cut||stuck?'Chạm một chấm vàng để bắt đầu đường mới.':at===undefined?'Chạm một chấm để xâu kim, rồi chạm hoặc kéo tới chấm kế tiếp.':'Còn '+left.size+' đường · cần ít nhất '+least+' lần xâu kim')}</p>
 <div className="sw-tools">
 <button disabled={!lines.length||busy} onClick={undo}>↶ Lùi</button>
 <button disabled={done||stuck||cut||!real.length} onClick={()=>{snip(true);tell('')}}>✂️ Cắt chỉ</button>
 <button disabled={done||tips<=0} onClick={()=>{const v=advise(edges,real);point(v);use(used+1);tell(v.from===at||at===undefined?'May theo đường màu cam.':'Bắt đầu lại ở đầu đường màu cam.')}}>🐱 Gợi ý {Math.max(0,tips)}</button>
 <button disabled={busy} onClick={drop}>Bỏ món</button></div>
 <button className="primary" disabled={!done||busy} onClick={()=>finish(real)}>{done?'Hoàn thành · '+stars+' sao':'Còn '+left.size+' đường may'}</button>
 </div>
}
