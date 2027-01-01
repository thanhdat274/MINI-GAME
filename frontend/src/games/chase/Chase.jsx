import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {maps,teams,seconds,colors,city,exits,needFor,escapesFor,side,start,advance,input} from './rules.mjs'
import {createView} from './scene.mjs'
import './chase.css'

const soundFiles={flip,match,miss,win}

const path='canh-sat-bat-cuop'
const bindings={KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2,KeyW:4,ArrowUp:4,KeyS:8,ArrowDown:8,ShiftLeft:16,ShiftRight:16,Space:16}
const opts=a=>a.map((v,i)=>[i,v])
function Settings({values,set}){
 return <>
 <Choices title="Đội chủ phòng" options={opts(teams)} value={values.mode} onChange={mode=>set({mode})}/>
 <Choices title="Thành phố" options={opts(maps)} value={values.map} onChange={map=>set({map})}/>
 <Choices title="Quân số tối thiểu · Máy bù chỗ trống" options={[2,6,10,20].map(v=>[v,String(v)])} value={values.size} onChange={size=>set({size})}/>
 </>
}
function Radar({s}){
 return <svg className="chaseRadar" viewBox="-6 -6 112 112" aria-label="Bản đồ thành phố">
 <rect x="-6" y="-6" width="112" height="112" fill="#122336"/>
 {city[s.map].map((b,i)=><rect key={i} x={b.x-6.5} y={b.y-6.5} width="13" height="13" rx="1" fill={b.park?'#3f8559':'#59637e'}/>)}
 {exits.map(e=><rect key={e.x} x={e.x-3} y="-3" width="6" height="6" fill="#34ff99"/>)}
 {s.loot<s.need&&s.bags.map(b=>!b.taken&&<circle key={b.i} cx={b.x} cy={b.y} r="2.15" fill="#ffdc2f"/>)}
 {s.players.map(p=>!p.out&&<circle key={p.i} cx={p.x} cy={p.y} r="3.2" fill={p.jail?'#bbb':colors[p.team]} stroke={p.jail?'#fff':'#000'} strokeWidth=".6"/>)}
 <circle cx={s.players[s.me].x} cy={s.players[s.me].y} r="5" strokeWidth="1.8" stroke="white" fill="none"/>
 </svg>
}
function Stage({game,clock,change,onPause}){
 const canvas=useRef(),[fail,setFail]=useState(false)
 const pauseRef=useRef(onPause);pauseRef.current=onPause
 useEffect(()=>{
  let view,frame
  try{view=createView(canvas.current)}catch{setFail(true);return}
  let source,preview
  function render(){
   const g=game.current
   if(!g?.players)return
   const now=clock()
   if(g!==source){preview=structuredClone(g);source=g}
   if(g.code)advance(preview,Math.min(now,g.at+300))
   view.paint(g.code?preview:g,now)
   if(g.phase==='play')frame=requestAnimationFrame(render)
  }
  render()
  function press(e){
   if(e.target.closest('input,dialog,textarea')||game.current?.phase!=='play')return
   if(e.type==='keydown'&&!e.repeat&&(e.code==='KeyP'||e.code==='Escape')&&!game.current?.code){
    e.preventDefault();pauseRef.current?.();return
   }
   const bit=bindings[e.code]
   if(!bit)return
   e.preventDefault()
   if(!e.repeat)change(bit,e.type==='keydown'?bit:0)
  }
  const reset=()=>change(31,0)
  window.addEventListener('keydown',press);window.addEventListener('keyup',press);window.addEventListener('blur',reset)
  return ()=>{
   cancelAnimationFrame(frame);view.dispose()
   window.removeEventListener('keydown',press);window.removeEventListener('keyup',press);window.removeEventListener('blur',reset)
  }
 },[])
 return fail?<p role="alert">Cần trình duyệt hỗ trợ WebGL 2 để mở thành phố 3D.</p>:<canvas ref={canvas} aria-label="Thành phố 3D"/>
}
function Pad({change,p,t}){
 const [pos,set]=useState([0,0])
 function steer(e){
  const el=e.currentTarget
  if(e.type==='pointerdown')el.setPointerCapture(e.pointerId)
  if(!el.hasPointerCapture(e.pointerId))return
  const b=el.getBoundingClientRect()
  const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
  const len=Math.hypot(x,y),d=Math.max(1,len/28)
  set([x/d,y/d])
  change(15,len<6?0:(Math.abs(x)>len*.38?(x>0?2:1):0)|(Math.abs(y)>len*.38?(y>0?8:4):0))
 }
 return <div className="chasePad">
 <div className="chaseStick" aria-label="Cần di chuyển" onPointerDown={steer} onPointerMove={steer} onLostPointerCapture={()=>{set([0,0]);change(15,0)}}>
 <span style={{transform:'translate('+pos[0]+'px,'+pos[1]+'px)'}}/></div>
 <button disabled={p.cool>t||!!p.jail} onClick={()=>{change(16,16);setTimeout(()=>change(16,0),140)}}>{p.cool>t?Math.ceil((p.cool-t)/20)+'s':'⚡ Tăng tốc'}</button>
 </div>
}
export default function Chase(){
 const sound=useGameSounds('chase:sound',soundFiles)
 const [code,room]=useState(()=>startCode('chase'))
 const [page,go]=useState(code?'enter':'menu'),[kind,choose]=useState('solo')
 const [config,setup]=useState({mode:0,map:0,size:6})
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false),[paused,setPaused]=useState(false)
 const game=useRef(null),offset=useRef(0),seq=useRef(0),pending=useRef(false),request=useRef(),held=useRef(0),pausedAt=useRef(0),pausedRef=useRef(false)
 pausedRef.current=paused
 const clock=()=>Date.now()+offset.current
 function togglePause(force){
  const g=game.current
  if(!g||g.code||g.phase!=='play')return
  const next=typeof force==='boolean'?force:!pausedRef.current
  if(next===pausedRef.current)return
  if(next){pausedAt.current=Date.now();held.current=0}
  else if(pausedAt.current){
   const delta=Date.now()-pausedAt.current
   g.at+=delta;g.begin+=delta;pausedAt.current=0
  }
  pausedRef.current=next;setPaused(next)
 }
 function menu(){
  seq.current++;game.current=null;held.current=0;pausedAt.current=0;pausedRef.current=false;setPaused(false);set(null);go('menu');wait(false);pending.current=false
  holdSeat('chase','');room('');warn('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 function update(g){
  if(g.match!==game.current?.match)held.current=0
  game.current=g;set({...g})
 }
 function local(){
  const {size,mode,map}=config
  const ids=Array.from({length:size},(_,i)=>i)
  offset.current=0;held.current=0;pausedAt.current=0;pausedRef.current=false;setPaused(false)
  update({...start(size,mode,map,ids.slice(1),Date.now()),me:0,host:0,names:ids.map(i=>i?'Máy '+i:'Bạn')})
 }
 async function send(op,patch={}){
  if(pending.current)return
  const g=game.current,id=++seq.current
  if(op!=='sync'){pending.current=true;wait(true)}
  try{
   const data={code,mode:g?.mode??config.mode,map:g?.map??config.map,size:g?.size??config.size,match:g?.match,keys:held.current,...patch}
   const r=op==='quick'?await joinAny('chase',data):await post('chase/'+op,data)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!g){room(r.code);holdSeat('chase',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   offset.current=r.now-Date.now();update(r);warn('')
  }catch(e){
   if(id!==seq.current)return
   if(!g||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(id===seq.current){pending.current=false;wait(false)}}
 }
 request.current=send
 function change(mask,value){
  const g=game.current
  if(!g||g.phase!=='play')return
  const k=(held.current&~mask)|value
  if(k===held.current)return
  held.current=k
  input(g,g.me,k)
  if(g.code)request.current('sync')
 }
 useEffect(()=>{if(page==='enter'&&!game.current)send('join')},[page])
 useEffect(()=>{
  if(!s)return
  if(!s.code){
   if(s.phase!=='play')return
   const hide=()=>{if(document.hidden)togglePause(true)}
   document.addEventListener('visibilitychange',hide)
   const timer=setInterval(()=>{
    const g=game.current
    if(!g||pausedRef.current||document.querySelector('dialog[open]'))return
    input(g,0,held.current)
    advance(g,clock());update(g)
   },50)
   return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hide)}
  }
  let stop=false,t
  async function poll(){
   await request.current('sync')
   if(!stop)t=setTimeout(poll,s.phase==='play'?145:900)
  }
  t=setTimeout(poll,150)
  return ()=>{stop=true;clearTimeout(t)}
 },[s?.code,s?.phase])
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="chaseGame"><h2>Cảnh sát bắt cướp</h2>
 <FindRoom code={code} type={room} busy={busy} request={send} back={menu}>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 if(!s)return <StartScreen path={path} start={()=>kind==='online'?go('online'):local()}>
 <Choices title="Cách chơi" value={kind} onChange={choose} options={[['solo','Đấu máy'],['online','Online · 2–20']]}/>
 <Settings values={config} set={patch=>setup({...config,...patch})}/>
 </StartScreen>
 const {phase,map,names,host,me,winner,tick}=s
 const p=s.players?.[me],event=s.events?.[0]
 const taken=s.players?.filter(q=>q.jail).length
 const remaining=Math.ceil((s.begin-clock())/1000)
 return <main className="chaseGame">
 {error&&<p role="alert">{error}</p>}
 {phase==='lobby'?<>
 <h2>Phòng {s.code}</h2>
 <Invite code={s.code} path={path} people={names.map((name,i)=>({name,tag:teams[side(s,i)]}))} host={host} me={me} size={20} busy={busy} change={host===me?v=>send('configure',v):undefined}
  rules={[['Đội chủ phòng',s.mode,opts(teams),'mode'],['Thành phố',s.map,opts(maps),'map'],['Quân số tối thiểu',s.size,[2,6,10,20].map(v=>[v,v+' người']),'size'],['Túi tiền phải gom',needFor(Math.max(s.size,names.length))+' túi · theo số người'],['Cướp phải thoát',escapesFor(Math.max(s.size,names.length))+' người · theo số người']]} note="Thiếu người thì máy bù chỗ trống."/>
 {host===me?
 <button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
 </>:<div className="chaseLayout">
 <div className="chaseMain">
 <div className="chaseHud"><b>{p.team?'🔴 Cướp':'🔵 Cảnh sát'}</b><b>💰 {s.loot}/{s.need}</b><b>🔒 {taken}/{s.players.filter(v=>v.team).length}</b><b aria-label="Cướp đã thoát">🏁 {s.out||0}/{escapesFor(s.players.length)}</b><b>⏱ {Math.ceil(seconds-tick/20)}s</b>{!s.code&&phase==='play'&&<button type="button" aria-label="Tạm dừng" onClick={()=>togglePause()}>{paused?'▶':'⏸'}</button>}<SoundButton sound={sound}/></div>
 <div className="chaseStage">
 <Stage key={s.begin} {...{game,clock,change}} onPause={()=>togglePause()}/>
 <Radar s={s}/>
 {phase==='play'&&!paused&&!p.out&&<Pad {...{change,p,t:tick}}/>}
 {paused&&phase==='play'&&<div className="chasePause"><h2>Tạm dừng</h2><button type="button" className="primary" onClick={()=>togglePause(false)}>▶ Tiếp tục</button><button type="button" onClick={local}>↻ Chơi lại</button></div>}
 {phase==='play'&&!paused&&(remaining>0||p.jail>tick)&&<strong>{remaining>0?remaining:'Bị bắt · '+Math.ceil((p.jail-tick)/20)+'s'}</strong>}
 {phase==='play'&&!paused&&p.out&&<strong>Bạn đã thoát · Chờ đồng đội</strong>}
 {phase==='end'&&<strong>🏆 {teams[winner]} thắng!</strong>}
 </div>
 <div className="chaseGoal">{phase==='end'?(winner===p.team?'Bạn thắng!':'Đội bạn đã thua.'):(event&&tick-event.t<36?names[event.i]+' '+event.what:p.team?s.loot===s.need?'Chạy tới cổng xanh phía bắc! Cần thêm '+(escapesFor(s.players.length)-(s.out||0))+' người thoát':'Nhặt túi vàng · Chạm đồng đội để cứu':'Áp sát để bắt cướp · Bảo vệ hai cổng phía bắc')}</div>
 {phase==='end'?(host===me?<button className="primary" onClick={()=>s.code?send('start'):local()}>Chơi lại</button>:<p>Chờ chủ phòng mở trận mới.</p>):<small className="keys-only">WASD / ← ↑ ↓ → di chuyển · Shift tăng tốc{!s.code?' · P/Esc tạm dừng':''}</small>}
 </div>
 <aside className="chaseSide">
 <div className="chaseTeams">{teams.map((label,i)=><section key={i} style={{borderColor:colors[i]}}><b>{label}</b>
 {s.players.filter(q=>q.team===i).map(q=><div key={q.i}>{q.out?'🏁 ':q.jail?'🔒 ':''}{q.i+1}. {names[q.i]} {q.i===me?'★':''} · {q.points}đ</div>)}</section>)}</div>
 <ModeButton onClick={async()=>{if(phase!=='play'||await askUser('Rời trận đấu?'))s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </aside>
 </div>}
 {phase==='lobby'&&<ModeButton onClick={async()=>{s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>}
 </main>
}
