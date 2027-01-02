import React,{useState,useEffect,useRef} from 'react'
import {read,save} from '../../storage'
import {Trash,Bin,partNames} from './Cover'
import {clock} from './Scene'
import {load,trash,bins,answer,judge,fee,limit,hints,sources} from './rules.mjs'

const draft='recycle:draft'
export default function Sorting({g,now,busy,finish,drop,hear}){
 const job=g.job,list=load(job),id=job.seed+':'+job.at
 // `cur` là các bước đã làm với món đang cầm: w rửa, s tháo, số là thùng đã bỏ.
 const [{moves,cur,used},set]=useState(()=>{
  try{const v=JSON.parse(read(draft));if(v.id===id&&Array.isArray(v.moves)&&v.moves.length<=list.length&&typeof v.cur==='string')return {moves:v.moves,cur:v.cur,used:v.used||0}}catch{}
  return {moves:[],cur:'',used:0}
 })
 const [note,tell]=useState(null),[hint,point]=useState(null),[move,drag]=useState(null)
 const from=useRef(null)
 useEffect(()=>save(draft,JSON.stringify({id,moves,cur,used})),[moves,cur,used])
 const v=list[moves.length],done=!v,kinds=v?trash[v.i][1]:[],split=cur.includes('s'),washed=cur.includes('w')
 const part=split?cur.replace(/\D/g,'').length:undefined,name=v&&(split?partNames[v.i][part]:trash[v.i][0])
 const open=bins.flatMap((b,k)=>b[4]<=job.lv?[k]:[]),rest=job.at+limit(job)-now,tips=hints(g)-used
 const right=moves.filter((m,k)=>m===answer(list[k])).length
 function put(k){
  if(done||busy)return
  point(null)
  const next=cur+k
  if(split&&part+1<kinds.length){
   hear('flip')
   tell([k===kinds[part],partNames[v.i][part]+(k===kinds[part]?' vào đúng thùng, còn một phần nữa.':' là '+bins[kinds[part]][1].toLowerCase()+'.')])
   return set({moves,cur:next,used})
  }
  const good=next===answer(v),label=trash[v.i][0]
  hear(good?'match':'flip')
  tell([good,good?'Đúng rồi! '+label+' → '+kinds.map(b=>bins[b][1].toLowerCase()).join(' + ')+'.'
   :kinds.length>1&&!split?label+' phải tháo rời trước khi bỏ.'
   :v.dirty&&!washed?label+' còn bẩn, phải rửa trước khi bỏ.'
   :label+' là '+kinds.map(b=>bins[b][1].toLowerCase()).join(' + ')+'.'])
  set({moves:[...moves,next],cur:'',used})
 }
 function wash(){
  if(!v.dirty||washed)return tell([null,washed?'Món này rửa sạch rồi.':'Món này sạch sẵn, không cần rửa.'])
  hear('flip');tell([true,'Đã rửa sạch, giờ chọn thùng.']);set({moves,cur:'w'+cur,used})
 }
 function take(){
  if(kinds.length<2||split)return tell([null,split?'Đã tháo rời rồi, bỏ từng phần vào thùng.':'Món này chỉ có một chất liệu, không cần tháo.'])
  hear('flip');tell([true,'Đã tháo thành '+partNames[v.i].map(t=>t.toLowerCase()).join(' và ')+'.']);set({moves,cur:cur+'s',used})
 }
 function help(){
  set({moves,cur,used:used+1})
  if(v.dirty&&!washed){point('w');return tell([null,'🤖 Món này bẩn, rửa trước nhé.'])}
  if(kinds.length>1&&!split){point('s');return tell([null,'🤖 Món này có hai chất liệu, tháo rời trước nhé.'])}
  const k=kinds[part??0];point(k);tell([null,'🤖 '+name+' bỏ vào thùng '+bins[k][1].toLowerCase()+'.'])
 }
 const reach=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-bin]')
 const over=move&&move.over
 const source=sources[job.source]
 if(done){
  const r=judge(job,moves),fast=job.fast&&rest>0,wrong=list.flatMap((t,k)=>moves[k]===answer(t)?[]:[t])
  return <div className="rc-sort"><div className="rc-result">
  <strong aria-label={r.stars+' sao'}>{'⭐'.repeat(r.stars)+'☆'.repeat(3-r.stars)}</strong>
  <h2>Đúng {r.good}/{r.total} món</h2>
  <div className="rc-goods">{r.got.map((n,k)=>n>0&&<span key={k}><svg viewBox="-34 -40 70 84" aria-hidden="true"><Bin k={k}/></svg><b>+{n}</b><small>{bins[k][1]}</small></span>)}</div>
  {r.stars===3&&<p>3 sao nên mỗi loại được thêm 1 phần nguyên liệu.</p>}
  {wrong.length>0&&<p>Nhớ nhé: {[...new Set(wrong.map(t=>(t.dirty?'rửa ':trash[t.i][1].length>1?'tháo ':'')+trash[t.i][0].toLowerCase()+' → '+trash[t.i][1].map(b=>bins[b][1].toLowerCase()).join(' + ')))].slice(0,4).join('; ')}.</p>}
  {job.fast&&<p>{rest>0?'⏱ Còn '+clock(rest)+' để nhận thêm 25%.':'Đã quá giờ nên không có thưởng nhanh tay.'}</p>}
  <button className="primary" disabled={busy} onClick={()=>finish(moves)}>Nhận {fee(g,job,r,fast)} xu và nguyên liệu</button></div></div>
 }
 return <div className="rc-sort">
 <div className="rc-row"><div><b>{source[0]} Rác từ {source[1].toLowerCase()}</b><small>Món {moves.length+1}/{list.length} · đúng {right}</small></div>
 <button disabled={busy} onClick={drop}>Trả chuyến</button></div>
 {job.fast&&<div className="rc-time"><progress value={Math.max(0,rest)} max={limit(job)}/><b>{rest>0?'⏱ '+clock(rest):'Hết giờ, vẫn làm tiếp được'}</b></div>}
 <div className="rc-belt-box">
 <svg viewBox="0 0 400 176" aria-hidden="true">
 <rect width="400" height="176" fill="#d9f3e4"/><path d="M0 0H400V22H0Z" fill="#b9e3cb"/>
 {[40,120,200,280,360].map(x=><path key={x} d={`M${x} 22V100`} stroke="#c6ead6" strokeWidth="10"/>)}
 <path d="M0 122H400V150H0Z" fill="#4f5b57" stroke="#3a4441" strokeWidth="2"/><path d="M0 112L10 104H400V122H0Z" fill="#8b98a3"/>
 <path className="rc-belt" d="M0 113H400" stroke="#dbe7df" strokeWidth="4" strokeDasharray="14 12"/>
 {[20,70,120,170,220,270,320,370].map(x=><circle key={x} cx={x} cy="136" r="9" fill="#c9d3da" stroke="#3a4441" strokeWidth="2"/>)}
 {list.slice(moves.length+1,moves.length+5).map((t,k)=><g key={moves.length+1+k} transform={`translate(${238+k*46} 86) scale(.46)`} opacity={1-k*.17}><Trash i={t.i} dirty={t.dirty}/></g>)}
 <ellipse cx="110" cy="110" rx="50" ry="9" fill="#ffe06b"/>
 </svg>
 <div key={moves.length+':'+(part??'')} className={'rc-item'+(move?' rc-held':'')} style={move?{transform:`translate(${move.x}px,${move.y}px)`}:undefined}
  onPointerDown={e=>{if(e.button||busy)return;e.currentTarget.setPointerCapture(e.pointerId);from.current=[e.clientX,e.clientY];drag({x:0,y:0})}}
  onPointerMove={e=>{if(from.current)drag({x:e.clientX-from.current[0],y:e.clientY-from.current[1],over:reach(e)?.dataset.bin})}}
  onPointerUp={e=>{if(!from.current)return;const k=reach(e)?.dataset.bin;from.current=null;drag(null);if(k!==undefined)put(Number(k))}}
  onPointerCancel={()=>{from.current=null;drag(null)}}>
 <svg viewBox="-46 -50 92 94" role="img" aria-label={name}><Trash i={v.i} dirty={v.dirty&&!washed} part={part}/></svg></div>
 <div className="rc-name"><b>{name}</b>{v.dirty&&!washed&&<small>Đang bẩn</small>}{split&&<small>Phần {part+1}/{kinds.length}</small>}</div>
 </div>
 <p className={'rc-note'+(note?.[0]===true?' rc-good':note?.[0]===false?' rc-bad':'')} role="status">{note?(note[0]===true?'✅ ':note[0]===false?'❌ ':'')+note[1]:'Chạm thùng đúng, hoặc kéo món rác thả vào thùng.'}</p>
 <div className="rc-tools">
 <button className={hint==='w'?'rc-hint':''} disabled={busy} onClick={wash}>🚿 Rửa</button>
 <button className={hint==='s'?'rc-hint':''} disabled={busy} onClick={take}>✂️ Tháo rời</button>
 <button disabled={busy||tips<=0} onClick={help}>🤖 Gợi ý {Math.max(0,tips)}</button></div>
 <div className="rc-bins" style={{'--n':open.length}}>{open.map(k=><button key={k} data-bin={k} className={(hint===k?'rc-hint ':'')+(over===String(k)?'rc-over':'')} disabled={busy} aria-label={'Thùng '+bins[k][1].toLowerCase()} onClick={()=>put(k)}>
 <svg viewBox="-34 -42 72 88" aria-hidden="true"><Bin k={k} open={over===String(k)}/></svg><small>{bins[k][1]}</small></button>)}</div>
 </div>
}
