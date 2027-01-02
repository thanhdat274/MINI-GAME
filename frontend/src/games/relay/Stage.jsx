import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import Sketch from '../paint/Sketch'
import GameSelect from '../../ui/GameSelect'
import {prompt} from './bots.mjs'
import {isArt,seconds} from './rules.mjs'
import './relay.css'

function Timer({g,offset}){
 const [,update]=useState(0)
 useEffect(()=>{
  if(g.paused)return
  const timer=setInterval(()=>update(v=>v+1),200)
  return ()=>clearInterval(timer)
 },[g.paused])
 const left=Math.max(0,Math.ceil((g.deadline-(g.paused||Date.now()+offset.current))/1000))
 return <div className={'rl-time'+(left<=8?' rl-short':'')}><b>⏱ {left}s</b><progress value={left} max={seconds(g)}/></div>
}
function Turn({g,command,busy}){
 const art=!!(g.round%2)
 const [value,set]=useState(()=>g.draft??(art?[]:''))
 const [seed,shuffle]=useState(g.suggestion)
 const saved=useRef(value),latest=useRef()
 latest.current={value,command}
 useEffect(()=>{
  if(g.paused||g.ready[g.me])return
  const timer=setInterval(async()=>{
   const {value,command}=latest.current
   if(value===saved.current)return
   if(await command({type:'draft',value}))saved.current=value
  },1100)
  return ()=>clearInterval(timer)
 },[g.paused,g.ready[g.me]])
 if(g.ready[g.me])return <section className="rl-wait">
 <b>✓ Đã gửi trang của bạn</b><p>Đang chờ {g.names.filter((_,i)=>!g.ready[i]).join(', ')}…</p>
 </section>
 const canSend=art?isArt(value):!!value.trim()
 const submit=()=>{if(canSend&&!busy&&!g.paused)command({type:'submit',value})}
 return <div className={'rl-turn '+(art?'rl-draw':g.round?'rl-guess':'rl-start')}>
 {art?<><div className="rl-caption"><small>Vẽ câu này</small><b>{g.previous}</b></div>
 <Sketch artist shared={g.draft||[]} onEdit={set}/></>:<>
 {!g.round?<div className="rl-idea">
 <div className="rl-icons" aria-hidden="true">💬　→　🎨　→　💭</div>
 <h2>Viết câu mở đầu</h2>
 <p>Người kế tiếp sẽ vẽ câu của bạn. Thử ghép một nhân vật với một hành động bất ngờ!</p>
 <div><button onClick={()=>set(prompt(seed))}>{prompt(seed)}</button>
 <button aria-label="Đổi gợi ý" onClick={()=>shuffle(seed+11)}>↻</button></div>
 </div>:<><b>Tranh này kể chuyện gì?</b><Sketch shared={g.previous}/></>}
 <form onSubmit={e=>{e.preventDefault();submit()}}>
 <input aria-label={g.round?'Câu đoán':'Câu mở đầu'} maxLength="100" placeholder={g.round?'Viết điều bạn nhìn thấy…':'Nhập câu hoặc chạm gợi ý…'} value={value} onChange={e=>set(e.target.value)}/>
 <small>{value.length}/100</small>
 </form>
 </>}
 <button className="primary rl-send" disabled={!canSend||busy||!!g.paused} onClick={submit}>{art?'Gửi tranh':g.round?'Gửi câu đoán':'Truyền câu'}</button>
 </div>
}
function Picture({data}){
 const [n,frame]=useState(data.length)
 useEffect(()=>{
  if(n>=data.length)return
  const timer=setTimeout(()=>frame(n+Math.max(1,Math.ceil(data.length/75))),35)
  return ()=>clearTimeout(timer)
 },[n,data])
 return <div className="rl-picture"><Sketch shared={data.slice(0,n)}/>
 <button onClick={()=>frame(n>=data.length?0:data.length)}>{n>=data.length?'▶ Phát lại':'Xem hết'}</button></div>
}
function Gallery({g,busy,command,replay}){
 const [b,show]=useState(g.me)
 const pages=g.books[b],end=g.phase==='end'
 const [k,turn]=useState(0)
 const page=pages[k],mine=page.i===g.me
 const votes=g.votes?.filter(v=>v?.b===b&&v?.k===k).length
 const chosen=g.vote?.b===b&&g.vote.k===k
 const previous=()=>{if(k)turn(k-1);else{show((b+g.books.length-1)%g.books.length);turn(pages.length-1)}}
 const next=()=>{if(k<pages.length-1)turn(k+1);else{show((b+1)%g.books.length);turn(0)}}
 return <div className="rl-gallery">
 <div className="rl-switch">
 <GameSelect ariaLabel="Chọn sổ" value={b} options={g.names.map((name,i)=>[i,'Sổ '+(i+1)+' · '+name])} onChange={v=>{show(Number(v));turn(0)}}/>
 <b>Trang {k+1}/{pages.length}</b>
 </div>
 <div className="rl-history">{pages.map((entry,i)=><button key={i} aria-pressed={k===i} aria-label={'Trang '+(i+1)} onClick={()=>turn(i)}>{i%2?'🎨':'💬'} {i+1}</button>)}</div>
 <div className="rl-paper">
 <small>{page.auto?'Máy làm thay':mine?'Bạn':g.names[page.i]} · {k===0?'Câu gốc':k%2?'Tranh vẽ':'Câu đoán'}</small>
 {k%2?<Picture key={b+'-'+k} data={page.value}/>:<div className="rl-quote">{page.value}</div>}
 {k===pages.length-1&&<p>Ban đầu · {pages[0].value}</p>}
 </div>
 <div className="rl-switch"><button aria-label="Trang trước" onClick={previous}>←</button>
 {end?<b>♥ {votes} phiếu</b>:<button className="primary" disabled={busy||!!g.vote||mine||page.auto} onClick={()=>command({type:'vote',b,k})}>{chosen?'♥ Đã chọn':g.vote?'Đã bình chọn':mine?'Trang của bạn':page.auto?'Máy làm thay':'♡ Bình chọn'}</button>}
 <button aria-label="Trang tiếp" onClick={next}>→</button></div>
 {end?<><div className="rl-scores">{g.names.map((v,i)=><span key={i}>{v} · {g.scores[i]} ♥</span>)}</div>
 {g.host===g.me?<button className="primary" onClick={replay} disabled={busy}>Chơi lại</button>:<small>Chờ chủ phòng mở ván mới</small>}</>:<small>{g.vote?'Đang chờ cả phòng bình chọn. Bạn vẫn xem được các sổ.':'Xem các sổ và chọn một trang yêu thích của người khác.'}</small>}
 </div>
}
export default function Stage({g,offset,command,pause,sound,busy,exit,replay}){
 const gallery=g.round===g.total,end=g.phase==='end'
 return <div className="rl-stage">
 <header className="rl-head">
 <b>{end?g.winner===-1?'Đồng hạng':g.winner===g.me?'🏆 Bạn thắng!':'🏆 '+g.names[g.winner]:gallery?'Bình chọn':'Lượt '+(g.round+1)+'/'+g.total}</b>
 {!end&&<Timer {...{g,offset}}/>}
 {!g.code&&!end&&<button aria-label={g.paused?'Tiếp tục':'Tạm dừng'} onClick={pause}>{g.paused?'▶':'Ⅱ'}</button>}
 <SoundButton sound={sound}/>
 </header>
 <div hidden={!!g.paused}>
 {gallery?<Gallery {...{g,busy,command,replay}}/>:<Turn key={g.round} {...{g,command,busy}}/>}
 </div>
 {!!g.paused&&<section className="rl-wait"><b>Tạm dừng</b><button className="primary" onClick={pause}>▶ Tiếp tục</button></section>}
 {!end&&<div className="rl-status"><b>Đã gửi {g.ready.filter(Boolean).length}/{g.names.length}</b>
 {g.names.map((name,i)=><span key={i} className={g.ready[i]?'rl-done':''}>{g.ready[i]?'✓ ':''}{i===g.me?'Bạn':name}</span>)}</div>}
 <ModeButton onClick={exit}>{g.code?'Rời phòng':'Đổi chế độ'}</ModeButton>
 </div>
}
