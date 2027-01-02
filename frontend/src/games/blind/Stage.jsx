import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import {arrows,labels,levels} from './rules.mjs'
import {mount} from './scene'
import './blind.css'

const keys=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','KeyW','KeyD','KeyS','KeyA']
function Board({g}){
 const ref=useRef(),current=useRef(g)
 current.current=g
 useEffect(()=>{
  const scene=mount(ref.current,current.current)
  let frame
  function draw(){scene.draw(current.current);frame=requestAnimationFrame(draw)}
  draw()
  return ()=>{cancelAnimationFrame(frame);scene.dispose()}
 },[])
 return <canvas ref={ref} aria-label={g.guide?'Bản đồ đội':'Khu vực sát chân'}/>
}
export default function Stage({g,offset,command,pause,sound,busy,exit,replay}){
 const [,refresh]=useState(0)
 const end=g.phase==='end',paused=!!g.paused,won=g.winner===g.team
 const now=g.paused||Date.now()+offset.current
 const wait=Math.max(0,g.wait-now),left=Math.max(0,Math.ceil((g.deadline-now)/1000))
 const disabled=end||paused||busy||(g.guide?g.queue.length>=5:wait>0)
 function direct(d){
  if(!disabled)command({type:g.guide?'signal':'step',d})
 }
 useEffect(()=>{
  if(end||paused)return
  const id=setInterval(()=>refresh(x=>x+1),100)
  return ()=>clearInterval(id)
 },[end,paused])
 useEffect(()=>{
  function down(e){
   const index=keys.indexOf(e.code)
   if(index<0||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return
   e.preventDefault()
   if(!e.repeat)direct(index%4)
  }
  window.addEventListener('keydown',down)
  return ()=>window.removeEventListener('keydown',down)
 })
 const hint=wait>500?'Gai đỏ · Đợi '+Math.ceil(wait/1000)+'s':g.found[g.team]===g.total?'Đã đủ ngọc · Đến cờ!':g.tiles.find(v=>v.kind===4&&v.z*g.n+v.x===g.at)?'Cần nhặt đủ ngọc!':g.guide?'Gửi tối đa 5 hướng':'Đi theo mũi tên đầu tiên'
 return <div className={'bm-stage '+(g.guide?'bm-guide':'bm-walker')}>
 <div className="bm-head">
 <b>{g.guide?'🧭 Chỉ đường':'🙈 Bịt mắt'}</b>
 <strong>{end?Math.ceil((g.endedAt-g.begin)/1000):left}s</strong>
 <b>💎 {g.found[g.team]}/{g.total}</b>
 {!g.code&&!end&&<button aria-label={paused?'Tiếp tục':'Tạm dừng'} onClick={pause}>{paused?'▶':'Ⅱ'}</button>}
 <SoundButton sound={sound}/></div>
 <div className="bm-meta">{levels[g.mode]} · Đội {g.team+1} cùng {g.names[g.me^1]}</div>
 <div className="bm-content">
 <div className="bm-board">
 <Board g={g}/>
 {paused&&<div className="bm-pause"><button className="primary" onClick={pause}>Tiếp tục</button></div>}
 </div>
 <div className="bm-panel">
 {end?<div className="bm-end">
 <h2>{won?'🏆 Đội bạn về đích!':g.winner>=g.found.length?'Hết giờ':'Đội '+(g.winner+1)+' thắng!'}</h2>
 <p>{g.steps} bước · {g.bumps} lần va tường</p>
 {g.me===g.host?<button className="primary" disabled={busy} onClick={replay}>Đổi vai & chơi lại</button>:<p>Chờ chủ phòng chơi lại</p>}
 </div>:<>
 <div className="bm-hint" role="status">{paused?'Tạm dừng':hint}</div>
 <div className="bm-route" aria-label="Chuỗi chỉ dẫn">
 {Array.from({length:5},(_,i)=><b key={i}>{arrows[g.queue[i]]||'·'}</b>)}
 {g.guide&&<button disabled={!g.queue.length||paused||busy} onClick={()=>command({type:'clear'})}>Xóa</button>}
 </div>
 <div className="bm-pad">{arrows.map((v,d)=><button key={d} aria-label={labels[d]} className={!g.guide&&g.queue[0]===d?'primary':''} onClick={()=>direct(d)} disabled={disabled}>{v}</button>)}</div>
 <small>{g.guide?'Chỉ đường':'Di chuyển'} · WASD hoặc phím mũi tên</small>
 </>}
 {(!end||g.found.length>1)&&<div className="bm-stats">
 {g.found.length>1?g.found.map((n,i)=><span key={i}>Đội {i+1} · {n} 💎</span>):<span>{g.steps} bước · {g.bumps} lần va tường</span>}
 </div>}
 </div>
 </div>
 <ModeButton onClick={exit}>{g.code?'Rời phòng':'Đổi chế độ'}</ModeButton>
 </div>
}
