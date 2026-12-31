import React,{useEffect,useRef,useState} from 'react'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import StartScreen,{Choices} from '../../StartScreen'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {start,advance,input,rank,courses,courseOf,length,skins} from './rules.mjs'
import {scene} from './scene.mjs'
import './dash.css'

const soundFiles={flip,match,miss,win}

const path='vuot-chuong-ngai-vat-3d'
const progress=()=>{
 try{return JSON.parse(localStorage.getItem('dash-stars'))||{stars:0,keys:[]}}
 catch{return {stars:0,keys:[]}}
}
function follow(g){
 const mine=g.runners.find(b=>b.i===g.me)
 if(g.phase==='end')return rank(g)[0]
 return mine&&!mine.done?mine:rank(g).find(b=>!b.done)||mine||g.runners[0]
}
function Stage({game,clock,control,action,onPause,onRestart}){
 const canvas=useRef(),swipe=useRef(null),[failed,fail]=useState(false)
 const hooks=useRef({action,onPause,onRestart});hooks.current={action,onPause,onRestart}
 useEffect(()=>{
  let arena,frame
  try{arena=scene(canvas.current)}catch{fail(true);return}
  let preview,source
  function render(){
   const g=game.current
   if(!g?.runners)return
   if(source!==g){source=g;preview=structuredClone(g)}
   input(preview,g.me,control.current.lane,control.current.jump,control.current.dive)
   if(preview.phase==='race')advance(preview,Math.min(clock(),g.at+450))
   arena.paint(preview,follow(preview))
   frame=requestAnimationFrame(render)
  }
  render()
  return ()=>{cancelAnimationFrame(frame);arena.dispose()}
 },[])
 useEffect(()=>{
  const press=e=>{
   if(e.target.closest('input,select,dialog'))return
   const k=e.code
   if(!e.repeat&&(k==='KeyP'||k==='Escape')&&!game.current?.code){e.preventDefault();hooks.current.onPause?.();return}
   if(!e.repeat&&k==='KeyR'&&!game.current?.code){e.preventDefault();hooks.current.onRestart?.();return}
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space','ShiftLeft','ShiftRight'].includes(k))return
   e.preventDefault()
   if(!e.repeat)hooks.current.action(['ArrowLeft','KeyA'].includes(k)?-1:['ArrowRight','KeyD'].includes(k)?1:['ShiftLeft','ShiftRight','KeyS','ArrowDown'].includes(k)?'dive':0)
  }
  window.addEventListener('keydown',press)
  return ()=>window.removeEventListener('keydown',press)
 },[])
 function onDown(e){
  if(e.pointerType==='mouse')return
  swipe.current={id:e.pointerId,x:e.clientX,y:e.clientY,done:false}
 }
 function onMove(e){
  const s=swipe.current
  if(!s||s.id!==e.pointerId||s.done)return
  const dx=e.clientX-s.x,dy=e.clientY-s.y
  if(Math.hypot(dx,dy)<28)return
  s.done=true
  if(Math.abs(dx)>Math.abs(dy))hooks.current.action(dx>0?1:-1)
  else hooks.current.action(dy<0?0:'dive')
 }
 function onUp(e){if(swipe.current?.id===e.pointerId)swipe.current=null}
 return failed?<p role="alert">Không mở được WebGL 2. Hãy bật tăng tốc đồ họa để chơi.</p>:<canvas aria-label="Đường đua 3D" ref={canvas} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}/>
}
export default function Dash(){
 const sound=useGameSounds('dash:sound',soundFiles)
 const [code,room]=useState(()=>startCode('dash'))
 const [page,go]=useState(code?'enter':'menu'),[mode,choose]=useState('solo'),[n,count]=useState(12)
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false),[paused,setPaused]=useState(false)
 const [stars,reward]=useState(()=>progress().stars),[skin,wear]=useState(0)
 const game=useRef(null),offset=useRef(0),seq=useRef(0),pending=useRef(false),control=useRef({}),request=useRef(),pausedAt=useRef(0),pausedRef=useRef(false)
 pausedRef.current=paused
 const clock=()=>Date.now()+offset.current
 function togglePause(force){
  const g=game.current
  if(!g||g.code||g.phase==='end')return
  const next=typeof force==='boolean'?force:!pausedRef.current
  if(next===pausedRef.current)return
  if(next)pausedAt.current=Date.now()
  else if(pausedAt.current){
   const delta=Date.now()-pausedAt.current
   g.at+=delta;g.begin+=delta;if(g.until)g.until+=delta;pausedAt.current=0
  }
  pausedRef.current=next;setPaused(next)
 }
 function menu(){
  seq.current++;game.current=null;pausedAt.current=0;pausedRef.current=false;setPaused(false);set(null);go('menu');wait(false);pending.current=false
  holdSeat('dash','');room('');warn('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 function update(g){
  const key=[g.match,g.round,g.begin].join('-')
  const mine=g.runners?.find(b=>b.i===g.me)
  if(mine&&control.current.key!==key)control.current={key,lane:mine.lane,jump:mine.jump,dive:mine.dive||0}
  if(['break','end'].includes(g.phase)&&g.order.includes(g.me)){
   const data=progress()
   if(!data.keys.includes(key)){
    data.stars+=g.phase==='end'?4:1
    data.keys=[key,...data.keys.slice(0,99)]
    try{localStorage.setItem('dash-stars',JSON.stringify(data))}catch{}
    reward(data.stars)
   }
  }
  game.current=g;set({...g})
 }
 function solo(){
  const ids=Array.from({length:n},(_,i)=>i)
  offset.current=0;pausedAt.current=0;pausedRef.current=false;setPaused(false)
  update({...start(n,Date.now(),ids.slice(1)),names:ids.map(i=>i?'Máy '+i:'Bạn'),skins:ids.map(i=>i?i%6:skin),me:0,host:0})
 }
 async function send(op){
  if(pending.current)return
  if(op!=='sync'){pending.current=true;wait(true)}
  const id=++seq.current,g=game.current
  try{
   const data={code,skin,match:g?.match,round:g?.round,lane:control.current.lane,jump:control.current.jump,dive:control.current.dive}
   const r=op==='quick'?await joinAny('dash',{skin}):await post('dash/'+op,data)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!g){room(r.code);holdSeat('dash',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   offset.current=r.now-Date.now();update(r);warn('')
  }catch(e){
   if(id!==seq.current)return
   if(!g||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(id===seq.current){pending.current=false;wait(false)}}
 }
 request.current=send
 function action(dir){
  const g=game.current,c=control.current
  if(!g||pausedRef.current||g.phase!=='race'||!g.runners.some(b=>b.i===g.me&&!b.done))return
  if(dir==='dive')c.dive=(c.dive||0)+1
  else if(dir)c.lane=Math.max(-2,Math.min(2,c.lane+dir))
  else c.jump++
  if(g.code)request.current('sync')
  else input(g,g.me,c.lane,c.jump,c.dive)
 }
 useEffect(()=>{if(page==='enter'&&!game.current)send('join')},[page])
 useEffect(()=>{
  if(!s||s.phase==='end'&&!s.code)return
  if(!s.code){
   const hide=()=>{if(document.hidden)togglePause(true)}
   const onModal=e=>{if(e.detail?.open)togglePause(true)}
   document.addEventListener('visibilitychange',hide)
   window.addEventListener('choivui:modal',onModal)
   const timer=setInterval(()=>{
    const g=game.current
    if(!g||pausedRef.current||document.querySelector('dialog[open]'))return
    advance(g,clock());update({...g})
   },50)
   return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hide);window.removeEventListener('choivui:modal',onModal)}
  }
  let stop=false,t
  async function poll(){
   await request.current('sync')
   if(!stop)t=setTimeout(poll,s.phase==='race'?300:900)
  }
  t=setTimeout(poll,350)
  return ()=>{stop=true;clearTimeout(t)}
 },[s?.code,s?.phase,s?.host])
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="dashGame"><h1>Vượt chướng ngại vật 3D</h1>
 <FindRoom code={code} type={room} busy={busy} request={send} back={menu}><p>2–30 người · Máy bổ sung nếu chưa đủ 6 người</p>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 if(!s)return <StartScreen path={path} start={()=>mode==='solo'?solo():go('online')}>
 <Choices title="Chế độ" value={mode} onChange={choose} options={[['solo','Đấu máy'],['online','Online','2–30 người']]}/>
 {mode==='solo'&&<Choices title="Số vận động viên" value={n} onChange={count} options={[6,12,20,30].map(x=>[x,String(x)])}/>}
 <div className="dashCloset"><b>Trang phục · ⭐ {stars}</b>
 {skins.map(([label,color,cost],i)=><button key={i} style={{borderColor:color}} disabled={stars<cost} aria-pressed={skin===i} onClick={()=>wear(i)}>{skin===i?'✓ ':''}{label} {stars<cost?'🔒 '+cost+'⭐':''}</button>)}</div>
 </StartScreen>
 const {phase,me,names,host,round,order}=s
 const mine=s.runners?.find(b=>b.i===me)
 const qualified=order?.includes(me)
 const sorted=s.runners&&rank(s)
 const focus=s.runners&&follow(s)
 const remain=Math.ceil((s.begin-clock())/1000)
 return <main className="dashGame">
 {error&&<p role="alert">{error}</p>}
 {phase==='lobby'?<>
 <h2>Phòng {s.code}</h2>
 <Invite code={s.code} path={path} people={names} host={host} me={me} size={30}
  rules={[['Số vòng','3 vòng, loại dần'],['Số người tối thiểu','6, máy bù chỗ trống'],['Đường đua','Ngẫu nhiên 3 trong '+courses.length+' đường'],['Mỗi vòng','48 giây']]}/>
 {host===me?<button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>Bắt đầu đua</button>:<p>Đợi chủ phòng xuất phát…</p>}
 </>:<>
 <div className="dashHud"><b>{round===2?'Chung kết':'Vòng '+(round+1)} · {courses[courseOf(s)][0]}</b><span>🏁 {order.length}/{s.limit}</span><span>⏱ {Math.ceil(48-s.time)}s</span>{!s.code&&phase!=='end'&&<button type="button" aria-label="Tạm dừng" onClick={()=>togglePause()}>{paused?'▶':'⏸'}</button>}<SoundButton sound={sound}/></div>
 <div className="dashStage">
 <Stage {...{game,clock,control,action}} onPause={()=>togglePause()} onRestart={solo}/>
 <div className="dashStatus">{focus.i===me?'Hạng '+(sorted.indexOf(mine)+1)+'/'+sorted.length:'Xem '+names[focus.i]} · {Math.max(0,Math.ceil(length(courseOf(s))-focus.z))} m</div>
 {paused&&phase!=='end'&&<div className="dashPause"><h2>Tạm dừng</h2><button type="button" className="primary" onClick={()=>togglePause(false)}>▶ Tiếp tục</button><button type="button" onClick={solo}>↻ Chơi lại (R)</button></div>}
 {phase==='race'&&!paused&&remain>0&&<strong>{remain}</strong>}
 {phase==='race'&&!paused&&!!mine?.stun&&<strong>Về cờ!</strong>}
 {phase==='race'&&!paused&&mine?.done&&<strong>Qua vòng!</strong>}
 {phase==='break'&&<strong>{qualified?'Qua vòng! +1 ⭐':'Đã bị loại'}<small>Vòng tiếp theo sắp bắt đầu</small></strong>}
 {phase==='end'&&<strong>🏆 {s.winner===me?'Bạn chiến thắng!':names[s.winner]+' thắng!'}<small>Trang phục · {stars} ⭐</small></strong>}
 </div>
 {phase==='end'?<>{host===me?<button className="primary" onClick={()=>s.code?send('start'):solo()}>Chơi lại</button>:<p>Chờ chủ phòng mở ván mới</p>}
 <p>{sorted.map((b,i)=>(i+1)+'. '+names[b.i]).join(' · ')}</p></>:mine?<>
 <div className="dashKeys">{[[-1,'←'],[1,'→'],[0,'Nhảy ↑'],['dive','Lao ⚡']].map(([dir,label])=><button key={dir} onClick={()=>action(dir)}>{label}</button>)}</div>
 <small className="keys-only">Tự chạy · A/D hoặc ←→ đổi làn · Space nhảy · Shift/S lao trên không{!s.code?' · P tạm dừng · R chơi lại':''}</small></>:<p>Bạn đã bị loại · Đang xem cuộc đua</p>}
 </>}
 <div><button className="mode-switch" onClick={async()=>{if(['lobby','end'].includes(phase)||!mine||await askUser('Rời cuộc đua?'))s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</button></div>
 </main>
}
