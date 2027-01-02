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
import {maps,teams,hide,limit,colors,forms,side,start,advance,input} from './rules.mjs'
import {createView} from './scene.mjs'
import '../chase/chase.css'
import './props.css'

const soundFiles={flip,match,miss,win}

const path='tron-tim-hoa-vat-3d'
const bindings={KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2,KeyW:4,ArrowUp:4,KeyS:8,ArrowDown:8,ShiftLeft:16,ShiftRight:16,Space:16}
const opts=a=>a.map((v,i)=>[i,v])
function Settings({values,set}){
 return <>
 <Choices title="Phe của bạn" options={opts(teams)} value={values.mode} onChange={mode=>set({mode})}/>
 <Choices title="Khu vực" options={opts(maps)} value={values.map} onChange={map=>set({map})}/>
 <Choices title="Quân số tối thiểu · Máy bù chỗ trống" options={[2,4,6,12].map(v=>[v,String(v)])} value={values.size} onChange={size=>set({size})}/>
 </>
}
function Stage({game,clock,change,onPause}){
 const canvas=useRef(),[fail,setFail]=useState(false)
 const pauseRef=useRef(onPause);pauseRef.current=onPause
 useEffect(()=>{
  let view,frame
  try{view=createView(canvas.current)}catch{setFail(true);return}

  function render(){
   const g=game.current
   if(!g?.players)return
   const now=clock()
   view.paint(g,now)
   frame=requestAnimationFrame(render)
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
 return fail?<p role="alert">Cần trình duyệt hỗ trợ WebGL 2 để mở sân chơi 3D.</p>:<canvas ref={canvas} aria-label="Khu vực 3D"/>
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
 <button disabled={p.cool>t||(!p.team&&t<hide)} onClick={()=>{change(16,16);setTimeout(()=>change(16,0),140)}}>{p.cool>t?Math.ceil((p.cool-t)/20)+'s':p.team?'Đổi hình':'Quét'}</button>
 </div>
}
export default function Props(){
 const sound=useGameSounds('props:sound',soundFiles)
 const soundRef=useRef(sound)
 soundRef.current=sound
 const [code,room]=useState(()=>startCode('props'))
 const [page,go]=useState(code?'enter':'menu'),[kind,choose]=useState('solo')
 const [config,setup]=useState({mode:1,map:0,size:6})
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false),[paused,setPaused]=useState(false)
 const lastScan=useRef(null),game=useRef(null),offset=useRef(0),seq=useRef(0),pending=useRef(false),request=useRef(),held=useRef(0),pausedAt=useRef(0),pausedRef=useRef(false)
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
  holdSeat('props','');room('');warn('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 function update(g){
  if(g.match!==game.current?.match){held.current=0;lastScan.current=null}
  const prev=game.current
  if(g.phase==='end'&&prev?.phase==='play')soundRef.current.play(g.winner===g.players[g.me].team?'win':'miss')
  if(g.players?.[g.me]?.scan?.t && g.players[g.me].scan.t!==lastScan.current){
   lastScan.current=g.players[g.me].scan.t
   soundRef.current.play(g.players[g.me].scan.hits?'match':'miss')
  }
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
   const r=op==='quick'?await joinAny('props',data):await post('props/'+op,data)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!g){room(r.code);holdSeat('props',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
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
  if(pausedRef.current||!g||g.phase!=='play')return
  const k=(held.current&~mask)|value
  if(k===held.current)return
  if(value===16)soundRef.current.play("flip")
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
 if(!s&&page==='online')return <main className="chaseGame propsGame"><h2>Trốn tìm hóa vật 3D</h2>
 <FindRoom code={code} type={room} busy={busy} request={send} back={menu}>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 if(!s)return <StartScreen path={path} start={()=>kind==='online'?go('online'):local()}>
 <Choices title="Cách chơi" value={kind} onChange={choose} options={[['solo','Đấu máy'],['online','Online · 2–12']]}/>
 <Settings values={config} set={patch=>setup({...config,...patch})}/>
 </StartScreen>
 const {phase,map,names,host,me,winner,tick}=s
 const p=s.players?.[me]
 const alive=s.players?.filter(q=>q.team&&!q.out).length
 const prep=tick<hide
 const recent=p?.scan&&tick-p.scan.t<24
 return <main className="chaseGame propsGame">
 {error&&<p role="alert">{error}</p>}
 {phase==='lobby'?<>
 <h2>Phòng {s.code}</h2>
 <Invite code={s.code} path={path} people={names.map((name,i)=>({name,tag:teams[side(s,i)]}))} host={host} me={me} size={12} busy={busy} change={host===me?v=>send('configure',v):undefined}
  rules={[['Đội chủ phòng',s.mode,opts(teams),'mode'],['Khu vực',s.map,opts(maps),'map'],['Quân số tối thiểu',s.size,[2,4,6,12].map(v=>[v,v+' người']),'size']]} note="Thiếu người thì máy bù chỗ trống."/>
 {host===me?
 <button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
 </>:<div className="chaseLayout">
 <div className="chaseMain">
 <div className="chaseHud"><b>{teams[p.team]}</b><b>Ẩn {alive}</b><b>⏱ {Math.ceil(((prep?hide:limit)-tick)/20)}s</b>{!s.code&&phase==='play'&&<button type="button" aria-label="Tạm dừng" onClick={()=>togglePause()}>{paused?'▶':'⏸'}</button>}<SoundButton sound={sound}/></div>
 <div className="chaseStage">
 <Stage key={s.match+":"+s.begin} {...{game,clock,change}} onPause={()=>togglePause()}/>
 
 {phase==='play'&&!paused&&!p.out&&<Pad {...{change,p,t:tick}}/>}
 {paused&&phase==='play'&&<div className="chasePause"><h2>Tạm dừng</h2><button type="button" className="primary" onClick={()=>togglePause(false)}>▶ Tiếp tục</button><button type="button" onClick={async()=>{if(await askUser("Bỏ ván đang chơi?"))local()}}>↻ Chơi lại</button></div>}
 {phase==='play'&&!paused&&prep&&!p.team&&<div className="propsWait">🔎<br/>Chờ phe trốn chọn chỗ<br/>{Math.ceil((hide-tick)/20)} giây</div>}
 {phase==='play'&&!paused&&p.out&&<strong>Đã bị tìm thấy</strong>}
 {phase==='end'&&<strong>🏆 {teams[winner]} thắng!</strong>}
 </div>
 <div className="chaseGoal">{phase==='end'?(winner===p.team?'Bạn thắng!':'Đội bạn đã thua.'):p.out?'Theo dõi đồng đội':p.team?(prep?'Chọn chỗ trốn':'Giữ kín vị trí')+' · '+forms[p.form]:prep?'Sẵn sàng đi tìm':recent?(p.scan.hits?'Bắt được '+p.scan.hits+' người!':'Quét hụt!'):p.cool>tick?'Quét lại sau '+Math.ceil((p.cool-tick)/20)+'s':s.hint&&tick-s.hint.t<80?'Tìm trong vùng vàng!':'Quét ô của bạn và 4 ô kề'}</div>
 {phase==='end'?(host===me?<button className="primary" onClick={()=>s.code?send('start'):local()}>Chơi lại</button>:<p>Chờ chủ phòng mở trận mới.</p>):<small className="keys-only">WASD / ← ↑ ↓ → di chuyển · Space {p.team?'đổi hình':'quét'}{!s.code?' · P/Esc tạm dừng':''}</small>}
 </div>
 <aside className="chaseSide">
 <div className="chaseTeams">{teams.map((label,i)=><section key={i} style={{borderColor:colors[i]}}><b>{label}</b>
 {s.players.filter(q=>q.team===i).map(q=><div key={q.i}>{q.out?'❌ ':''}{q.i+1}. {names[q.i]} {q.i===me?'★':''}{!i&&' · '+q.points+'đ'}</div>)}</section>)}</div>
 <ModeButton onClick={async()=>{if(phase!=='play'||await askUser('Rời trận đấu?'))s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </aside>
 </div>}
 {phase==='lobby'&&<ModeButton onClick={async()=>{s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>}
 </main>
}
