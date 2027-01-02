import React,{useEffect,useState} from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import {maps} from './rules.mjs'
import './mind.css'

function Timer({g,offset}){
 const [,tick]=useState(0)
 useEffect(()=>{
  if(g.paused)return
  const id=setInterval(()=>tick(x=>x+1),200)
  return ()=>clearInterval(id)
 },[g.paused])
 const left=Math.max(0,Math.ceil((g.deadline-(g.paused||Date.now()+offset.current))/1000))
 return <div className="mc-time"><progress value={left} max={g.reveal?10:20}/><b>{left}s</b></div>
}
function Review({g}){
 const [k,select]=useState(g.total-1)
 const item=g.history[k]
 const matches=g.names.map((name,i)=>({name,i,count:g.history.filter(h=>h.answers[i]>=0&&h.answers[i]===h.answers[g.me]).length})).filter(p=>p.i!==g.me).sort((a,b)=>b.count-a.count)
 const best=matches[0].count
 const duo=g.names.length===2
 const leaders=g.names.flatMap((name,i)=>g.scores[i]===Math.max(...g.scores)?[i===g.me?'Bạn':name]:[])
 return <section className="mc-result">
 <h2>{duo?g.duoWin?'🏆 Hai bạn cùng thắng!':'Chưa đủ nửa số câu':g.winner<0?'Cả nhóm hòa điểm':'🏆 '+leaders.join(', ')+(leaders.length>1?' đồng hạng nhất':' thắng!')}</h2>
 <div className="mc-rate">{Math.round(best*100/g.total)}%</div>
 <p>{best?'Bạn hợp ý nhất với '+matches.filter(p=>p.count===best).map(p=>p.name).join(', ')+' · '+best+'/'+g.total+' câu':'Bạn chưa trùng đáp án với ai'}</p>
 <details open><summary>Xem lại từng câu</summary>
 <div className="mc-pages">{g.history.map((h,j)=><button key={j} aria-pressed={j===k} onClick={()=>select(j)}>{j+1}</button>)}</div>
 <b>{item.title}</b>
 <Groups item={item} g={g}/>
 </details>
 </section>
}
function Groups({item,g}){
 return <div className="mc-groups">{[...item.options,'Hết giờ'].map((label,k)=>{
  const ids=item.answers.flatMap((a,i)=>a===(k===4?-1:k)?[i]:[])
  if(!ids.length)return null
  return <div key={k} className={ids.includes(g.me)?'mc-own':''}><b>{label}</b><span>{ids.map(i=>i===g.me?'Bạn':g.names[i]).join(' · ')}</span></div>
 })}</div>
}
export default function Stage({g,offset,command,pause,sound,busy,exit,replay}){
 const end=g.phase==='end',locked=g.ready[g.me],gain=g.gains[g.me]
 const order=g.names.map((_,i)=>i).sort((a,b)=>g.scores[b]-g.scores[a])
 return <div className="mc-stage">
 <div className="mc-top"><b>{end?'Kết quả':'Câu '+(g.round+1)+'/'+g.total}</b>
 {!end&&<Timer {...{g,offset}}/>}
 {!g.code&&!end&&<button aria-label={g.paused?'Tiếp tục':'Tạm dừng'} onClick={pause}>{g.paused?'▶':'Ⅱ'}</button>}
 <SoundButton sound={sound}/></div>
 {g.paused?<div className="mc-card"><h2>Tạm dừng</h2><button className="primary" onClick={pause}>Tiếp tục</button></div>:<>
 <div className="mc-card">
 {end?<Review g={g}/>:<>
 <small>{maps[g.topic]} · {g.reveal?'Đã mở đáp án':'Chọn một đáp án'}</small>
 <h2>{g.title}</h2>
 {g.reveal?<><div className="mc-gain">{g.mine<0?'Bạn đã hết giờ':gain?'⚡ +'+gain+' điểm · '+gain+' người trùng ý':'Chỉ mình bạn chọn đáp án này'}</div>
 <Groups item={g} g={g}/>
 <button className="primary" disabled={busy||locked} onClick={()=>command({type:'next'})}>{locked?'Đang chờ cả nhóm':'Câu tiếp →'}</button></>:<>
 <div className="mc-options">{g.options.map((o,i)=>{
  const split=o.indexOf(' ')
  return <button key={i} aria-pressed={g.mine===i} disabled={busy||locked} onClick={()=>command({type:'pick',value:i})}><span aria-hidden="true">{o.slice(0,split)}</span>{o.slice(split+1)}</button>
 })}</div>
 <p role="status">{locked?'🔒 Đã chốt · Chờ mở đáp án':g.names.length===2?'Trùng ít nhất '+Math.ceil(g.total/2)+' câu để cùng thắng':'Mỗi người cùng ý với bạn đem lại 1 điểm'}</p>
 </>}
 </>}
 </div>
 {end&&(g.host===g.me?<button className="primary mc-again" disabled={busy} onClick={replay}>Chơi lại</button>:<p>Chờ chủ phòng mở ván mới</p>)}
 <div className="mc-line"><b>{end?'Bảng điểm':g.ready.filter(Boolean).length+'/'+g.names.length+(g.reveal?' sẵn sàng':' đã chọn')}</b>{g.code&&<span>Phòng {g.code}</span>}</div>
 <div className="mc-scores">{order.map(i=><div key={i} className={g.me===i?'mc-own':''}><span>{!end&&g.ready[i]?'✓ ':''}{i===g.me?'Bạn':g.names[i]}</span><b>{g.scores[i]} ⚡</b></div>)}</div>
 </>}
 <ModeButton onClick={exit}>{g.code?'Rời phòng':'Đổi chế độ'}</ModeButton>
 </div>
}
