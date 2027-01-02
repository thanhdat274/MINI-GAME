import React,{useState,useRef,useEffect} from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import SegmentedControl from '../../ui/SegmentedControl'
import {askUser} from '../../ask'
import {room} from './scene.mjs'
import {maps,tools,profile,people,majority,places,distance,walkable} from './rules.mjs'
import {cases} from './cases.mjs'
import './detective.css'

function Scene({g,dispatch,focus}){
 const {sites}=cases[g.map]
 const canvas=useRef(),marks=useRef([]),tags=useRef([]),data=useRef(),view=useRef()
 const [failed,fail]=useState(false)
 data.current={g,dispatch}
 useEffect(()=>{
  let frame
  try{view.current=room(canvas.current,g,marks.current,tags.current)}
  catch(e){console.error(e);fail(true);return}
  function draw(t){
   view.current.paint(data.current.g,t)
   frame=requestAnimationFrame(draw)
  }
  draw(0)
  function press(e){
   if(canvas.current.closest('[hidden]')||e.target.closest('input,dialog,textarea')||document.querySelector('dialog[open]'))return
   const d={KeyW:-12,ArrowUp:-12,KeyS:12,ArrowDown:12,KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1}[e.code]
   if(!d)return
   e.preventDefault()
   const {g,dispatch}=data.current,p=g.players[g.me]
   if(e.repeat&&p.moving)return
   if(walkable(p.id+d)&&distance(p.id,p.id+d)===1)dispatch({type:'walk',id:p.id+d})
  }
  window.addEventListener('keydown',press)
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',press);view.current.dispose()}
 },[])
 function go(e){
  const id=view.current?.cell(e),k=places.indexOf(id)
  if(k>=0)dispatch({type:'visit',k})
  else if(walkable(id))dispatch({type:'walk',id})
 }
 return <div className="dt-room">
 <canvas ref={canvas} aria-label="Hiện trường 3D" onClick={go}/>
 {sites.map((name,k)=><button key={k} aria-label={(k+1)+'. '+name} title={name} ref={el=>marks.current[k]=el} className={'dt-pin'+(g.found[k]?' dt-found':'')+(focus===k?' dt-focus':'')} onClick={()=>dispatch({type:'visit',k})}>{k+1}</button>)}
 {g.players.map((p,i)=><span key={i} className="dt-tag" ref={el=>tags.current[i]=el}>{g.me===i?'Bạn':'#'+(i+1)}</span>)}
 {failed&&<p className="dt-alert">Trình duyệt cần hỗ trợ WebGL 2. Dùng danh sách dấu vết để tiếp tục.</p>}
 </div>
}
function Timer({g,offset}){
 const [,tick]=useState(0)
 useEffect(()=>{
  if(g.paused||g.phase==='end')return
  const id=setInterval(()=>tick(v=>v+1),200)
  return ()=>clearInterval(id)
 },[g.paused,g.phase])
 const t=Math.max(0,Math.ceil((g.deadline-(g.paused||g.endedAt||Date.now()+offset.current))/1000))
 return <strong className="dt-timer">⏱ {Math.floor(t/60)}:{String(t%60).padStart(2,'0')}</strong>
}
export default function Stage({g,offset,command,sound,pause,busy,exit,replay}){
 const {sites,needed,descriptions,hint}=cases[g.map]
 const [tab,open]=useState(0),[focus,select]=useState(null),[notice,tell]=useState(''),[excluded,exclude]=useState([])
 const p=g.players[g.me],end=g.phase==='end',count=g.found.filter(Boolean).length
 const found=g.found[focus],arrived=focus!==null&&p.target===focus&&distance(p.id,places[focus])===1
 const votes=i=>g.players.filter((q,k)=>!g.bots.includes(k)&&q.vote===i).length
 function dispatch(a){
  if(busy||g.paused||end)return
  tell('')
  select(a.type==='walk'?null:a.k)
  if(a.type==='visit'&&g.found[a.k])return
  command(a)
 }
 function inspect(tool){
  if(needed[focus]!==tool){tell('Dụng cụ này không phù hợp. Thử lại nhé.');sound.play('miss');return}
  dispatch({type:'inspect',k:focus,tool})
 }
 async function accuse(i){
  if(await askUser('Bỏ phiếu cho '+people[i]+'? Đủ '+majority(g)+' phiếu sẽ chốt ngay và kết thúc vụ án.'))command({type:'vote',suspect:i})
 }
 const list=<section className="dt-notes">
 <h3>Chứng cứ chung · {count}/6</h3>
 {sites.map((name,i)=><article key={i}><b>{i+1}. {name} ·</b> {g.found[i]?<><span>{g.found[i].text}</span><small> · {g.names[g.found[i].by]}</small></>:'Chưa thu thập'}</article>)}
 </section>
 return <div className="dt-play">
 <div className="dt-bar"><b>{maps[g.map]}</b><Timer {...{g,offset}}/>
 {!g.code&&!end&&<button aria-label={g.paused?'Tiếp tục':'Tạm dừng'} onClick={pause}>{g.paused?'▶':'Ⅱ'}</button>}
 <SoundButton sound={sound}/></div>
 {end?<section className="dt-result">
 <h2>{g.winner===0?'Đã phá án!':g.accused==null?'Hết giờ điều tra':'Kết luận chưa đúng'}</h2>
 <p>Thủ phạm là <b>{people[g.culprit]}</b> · {profile(g.suspects[g.culprit]).join(' · ')}</p>
 <p>{g.words[2]} {g.words[5]}</p>
 {g.accused!=null&&g.winner!==0&&<p>Đội đã chọn {people[g.accused]}.</p>}
 <p>{g.players.map((_,i)=>g.names[i]+' · '+g.found.filter(f=>f?.by===i).length).join('　')}</p>
 {g.host===g.me?<button className="primary" disabled={busy} onClick={replay}>Chơi lại</button>:<p>Chờ chủ phòng mở ván mới.</p>}
 </section>:g.paused?<div className="dt-result"><h2>Tạm dừng</h2><button className="primary" onClick={pause}>▶ Tiếp tục</button></div>:<>
 <SegmentedControl className="dt-tabs" size="sm" fullWidth ariaLabel="Điều tra" value={tab} onChange={open} options={['Hiện trường','Hồ sơ '+count+'/6','Nghi phạm'].map((v,i)=>[i,v])}/>
 <div hidden={tab!==0} className="dt-investigate">
 <Scene {...{g,dispatch,focus}}/>
 <aside className="dt-tools">
 <b>{g.time} · {g.story}</b>
 <small className="dt-team">{g.names.map((name,i)=>i===g.me?'':('#'+(i+1)+' '+name)).filter(Boolean).join(' · ')}</small>
 <div className="dt-spots">{sites.map((v,k)=><button key={k} aria-pressed={focus===k} disabled={busy} onClick={()=>dispatch({type:'visit',k})}>{g.found[k]?'✓':k+1} {v}</button>)}</div>
 {focus===null?<p>{count===6?'Đã đủ chứng cứ. Mở Nghi phạm để bỏ phiếu.':'Chạm vào số vàng để đi tới. Dùng WASD hoặc chạm sàn để đi lại.'}</p>:found?<p className="dt-evidence"><b>{g.names[found.by]} · {sites[focus]}</b><br/>{found.text}</p>:!arrived?<p>Đang đến {sites[focus].toLowerCase()}…</p>:<>
 <p>{descriptions[focus]}</p>
 <div className="dt-kit">{tools.map((v,i)=><button key={i} disabled={busy} onClick={()=>inspect(i)}>{['🔎','📷','💬','🔦'][i]} {v}</button>)}</div>
 {notice&&<small role="alert">{notice}</small>}
 </>}
 </aside>
 </div>
 {tab===1&&<>{list}<p className="dt-help">Ai có mặt lúc {g.time}? Chỉ người này khai thật. Đối chiếu huy hiệu với màu áo và cỡ giày.{hint&&' '+hint}</p></>}
 {tab===2&&<>
 <div className="dt-help">{count<6?'Thu thập đủ 6 manh mối để bỏ phiếu.':('Cần '+majority(g)+' phiếu để kết luận. Có thể đổi phiếu trước khi đủ đa số.')} Gạch tên chỉ có hiệu lực trên máy bạn.</div>
 <section className="dt-files">{g.suspects.map((code,i)=><article key={i} className={excluded.includes(i)?'dt-crossed':''}>
 <b>{people[i]} {votes(i)>0?'· '+votes(i)+' phiếu':''}</b><span>{profile(code).join(' · ')}</span>
 <div><button onClick={()=>exclude(old=>old.includes(i)?old.filter(n=>n!==i):[...old,i])}>{excluded.includes(i)?'Hoàn tác':'Gạch tên'}</button>
 <button disabled={count!==6||busy||excluded.includes(i)} aria-pressed={p.vote===i} onClick={()=>accuse(i)}>{p.vote===i?'Đã chọn':'Bỏ phiếu'}</button></div>
 </article>)}</section>
 </>}
 </>}
 <ModeButton onClick={exit}>{g.code?'Rời phòng':'Đổi chế độ'}</ModeButton>
 </div>
}
