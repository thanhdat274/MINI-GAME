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
import {maps,routes,modes,goals,colors,wind,rock,side,top,rope,stride,distance,start,advance,input} from './rules.mjs'
import {createView} from './scene.mjs'
import './climb.css'

const soundFiles={flip,match,miss,win}

const path='leo-nui-noi-day'
const first={KeyA:1,KeyD:2,KeyW:4,KeyS:8,Space:16,KeyE:32}
const second={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,Enter:16,ShiftRight:32}
const opts=a=>a.map((v,i)=>[i,v])
function Settings({values,set,min=1}){
 const {mode,map,size}=values
 const sizes=mode===2?[4,6,8]:[1,2,3,4,5,6,7,8]
 return <>
 <Choices title="Thử thách" columns={2} options={opts(modes)} value={mode} onChange={mode=>set({mode,size:mode===2?[4,6,8].find(v=>v>=size):size})}/>
 <p>{goals[mode]}</p>
 <Choices title="Tuyến núi" options={maps.map((v,i)=>[i,v,routes[i].length-1+' bậc'])} value={map} onChange={map=>set({map})}/>
 <Choices title="Quân số · Máy bù chỗ trống" columns={mode===2?3:4} options={sizes.filter(v=>v>=min).map(v=>[v,mode===2?v/2+'v'+v/2:String(v)])} value={size} onChange={size=>set({size})}/>
 </>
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
   const bit=first[e.code]||second[e.code]
   if(!bit)return
   e.preventDefault()
   if(!e.repeat)change(bit,e.type==='keydown'?bit:0,game.current.pair&&second[e.code]?1:0)
  }
  const reset=()=>{change(63,0);if(game.current?.pair)change(63,0,1)}
  window.addEventListener('keydown',press);window.addEventListener('keyup',press);window.addEventListener('blur',reset)
  return ()=>{
   cancelAnimationFrame(frame);view.dispose()
   window.removeEventListener('keydown',press);window.removeEventListener('keyup',press);window.removeEventListener('blur',reset)
  }
 },[])
 return fail?<p role="alert">Cần trình duyệt hỗ trợ WebGL 2 để mở núi 3D.</p>:<canvas ref={canvas} aria-label="Vách núi 3D"/>
}
function Pad({change}){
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
 return <div className="climbPad">
 <div className="climbStick" aria-label="Cần di chuyển" onPointerDown={steer} onPointerMove={steer} onLostPointerCapture={()=>{set([0,0]);change(15,0)}}>
 <span style={{transform:'translate('+pos[0]+'px,'+pos[1]+'px)'}}/></div>
 <div className="climbActions">{[16,32].map(bit=><button key={bit} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);change(bit,bit)}} onLostPointerCapture={()=>change(bit,0)}>{bit===16?'Nhảy':'Neo dây'}</button>)}</div>
 </div>
}
export default function Climb(){
 const sound=useGameSounds('climb:sound',soundFiles)
 const [code,room]=useState(()=>startCode('climb'))
 const [page,go]=useState(code?'enter':'menu'),[kind,choose]=useState('solo')
 const [config,setup]=useState({mode:0,map:0,size:2})
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false),[paused,setPaused]=useState(false)
 const game=useRef(null),offset=useRef(0),seq=useRef(0),pending=useRef(false),request=useRef(),held=useRef(0)
 const held2=useRef(0),pausedAt=useRef(0),pausedRef=useRef(false),[records,save]=useState(()=>{try{return JSON.parse(localStorage.getItem('climb-times'))||{}}catch{return {}}})
 pausedRef.current=paused
 const clock=()=>Date.now()+offset.current
 function togglePause(force){
  const g=game.current
  if(!g||g.code||g.phase!=='play')return
  const next=typeof force==='boolean'?force:!pausedRef.current
  if(next===pausedRef.current)return
  if(next){pausedAt.current=Date.now();held.current=0;held2.current=0}
  else if(pausedAt.current){
   const delta=Date.now()-pausedAt.current
   g.at+=delta;g.begin+=delta;pausedAt.current=0
  }
  pausedRef.current=next;setPaused(next)
 }
 function menu(){
  seq.current++;game.current=null;held.current=0;held2.current=0;pausedAt.current=0;pausedRef.current=false;setPaused(false);set(null);go('menu');wait(false);pending.current=false
  holdSeat('climb','');room('');warn('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 function update(g){
  if(g.match!==game.current?.match)held.current=0
  if(g.phase==='end'&&(!g.code||game.current?.phase!=='end')&&!g.recorded&&g.winner===side(g,g.me)){
   g.recorded=true
   const key=[g.map,g.mode,g.players.length].join('-')
   const result={...records,[key]:Math.min(records[key]||Infinity,g.tick)}
   save(result)
   try{localStorage.setItem('climb-times',JSON.stringify(result))}catch{warn('Không thể lưu kỷ lục trên máy.')}
  }
  game.current=g;set({...g})
 }
 function local(){
  const {size,mode,map}=config
  const ids=Array.from({length:size},(_,i)=>i)
  offset.current=0;held.current=0;pausedAt.current=0;pausedRef.current=false;setPaused(false)
  const pair=kind==='pair'
  held2.current=0
  update({...start(size,mode,map,ids.slice(pair?2:1),Date.now()),pair,me:0,host:0,names:ids.map(i=>!i?'Bạn':pair&&i===1?'Người 2':'Máy '+i)})
 }
 async function send(op,patch={}){
  if(pending.current)return
  const g=game.current,id=++seq.current
  if(op!=='sync'){pending.current=true;wait(true)}
  try{
   const data={code,mode:g?.mode??config.mode,map:g?.map??config.map,size:g?.size??config.size,match:g?.match,keys:held.current,...patch}
   const r=op==='quick'?await joinAny('climb',data):await post('climb/'+op,data)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!g){room(r.code);holdSeat('climb',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   offset.current=r.now-Date.now();update(r);warn('')
  }catch(e){
   if(id!==seq.current)return
   if(!g||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(id===seq.current){pending.current=false;wait(false)}}
 }
 request.current=send
 function change(mask,value,i=0){
  const g=game.current
  if(!g||g.phase!=='play')return
  const keys=i?held2:held
  const k=(keys.current&~mask)|value
  if(k===keys.current)return
  keys.current=k
  input(g,g.pair?i:g.me,k)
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
    if(g.pair)input(g,1,held2.current)
    advance(g,clock());update(g)
   },33)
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
 if(!s&&page==='online')return <main className="climbGame"><h2>Leo núi nối dây 3D</h2>
 <FindRoom code={code} type={room} busy={busy} request={send} back={menu}>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 const best=records[[config.map,config.mode,config.size].join('-')]
 if(!s)return <StartScreen path={path} start={()=>kind==='online'?go('online'):local()}>
 <Choices title="Cách chơi" value={kind} onChange={v=>{choose(v);if(v!=='solo'&&config.size===1)setup({...config,size:2})}} options={[['solo','Một người','Có thể thêm máy'],['pair','Chung máy','2 người'],['online','Online','2–8 người']]}/>
 <Settings values={config} min={kind==='solo'?1:2} set={patch=>setup({...config,...patch})}/>
 {best&&<b>🏅 Kỷ lục trên máy · {(best/30).toFixed(1)} giây</b>}
 <small>Đứng yên rồi nhảy để hướng tới vòng vàng. Giữ neo để kéo người đang treo lên.</small>
 </StartScreen>
 const {phase,names,me,host,tick,winner,mode,map}=s
 const p=s.players?.[me],team=side(s,me),left=Math.ceil((s.begin-clock())/1000)
 const near=p?s.players.filter(q=>Math.abs(q.i-me)===stride(s)):[]
 const tension=Math.min(100,Math.round(100*Math.max(0,...near.map(q=>distance(p,q)))/rope))
 const danger=p&&rock(s,p.ground)<36
 const title=winner===99?(mode===1?'Hết thời gian':'Cả đội đã rơi'):winner===-1?'Hòa trận':winner===team?'🏆 Chinh phục đỉnh núi!':'Đội bạn về sau'
 return <main className="climbGame">
 {error&&<p role="alert">{error}</p>}
 {phase==='lobby'?<>
 <h2>Phòng {s.code}</h2>
 <Invite code={s.code} path={path} people={names.map((name,i)=>({name,tag:mode===2&&(i%2?'Đội đỏ':'Đội xanh')}))} host={host} me={me} size={s.size} busy={busy}
  change={host===me?v=>send('configure',v.mode===2?{...v,size:[4,6,8].find(n=>n>=s.size)}:v):undefined}
  rules={[['Thử thách',mode,opts(modes),'mode'],['Tuyến núi',map,maps.map((v,i)=>[i,v+' · '+(routes[i].length-1)+' bậc']),'map'],
   ['Quân số',s.size,(mode===2?[4,6,8]:[2,3,4,5,6,7,8]).filter(v=>v>=names.length).map(v=>[v,mode===2?v/2+'v'+v/2:v+' người']),'size']]} note={goals[mode]+' Máy bù chỗ trống.'}/>
 {host===me?
 <button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>Bắt đầu leo</button>:<p>Đợi chủ phòng bắt đầu</p>}
 </>:<div className="climbLayout">
 <div className="climbMain">
 <div className="climbHud"><b>⛰ {p.best}/{top(s)}</b><b>🚩 {s.flags[team]}</b><b>Rơi {s.falls[team]}</b><b>⏱ {s.limit?Math.ceil((s.limit-tick)/30):(tick/30).toFixed(1)}s</b>{!s.code&&phase==='play'&&<button type="button" aria-label="Tạm dừng" onClick={()=>togglePause()}>{paused?'▶':'⏸'}</button>}<SoundButton sound={sound}/></div>
 <div className="climbStage">
 <Stage key={s.begin} {...{game,clock,change}} onPause={()=>togglePause()}/>
 <div className="climbStatus">{near.length>0&&<span className={tension>90?'taut':''}>Dây {tension}%</span>}<span>{maps[map]}</span></div>
 {phase==='play'&&!paused&&<Pad change={change}/>}
 {phase==='play'&&!paused&&s.pair&&<div className="climbSecond"><Pad change={(mask,value)=>change(mask,value,1)}/></div>}
 {paused&&phase==='play'&&<div className="climbPause"><h2>Tạm dừng</h2><button type="button" className="primary" onClick={()=>togglePause(false)}>▶ Tiếp tục</button><button type="button" onClick={local}>↻ Chơi lại</button></div>}
 {phase==='play'&&!paused&&(left>0||danger||wind(s)!==0||p.anchor||p.air>42)&&<strong>{left>0?left:danger?'Đá rơi · Giữ neo!':p.anchor?'⚓ Đang neo':p.air>42?'Cần kéo dây!':wind(s)>0?'Gió →':'← Gió'}</strong>}
 {phase==='end'&&<strong>{title}</strong>}
 </div>
 <div className="climbGoal">{phase==='end'?'Thời gian · '+(tick/30).toFixed(1)+'s':goals[mode]}</div>
 {phase==='end'?(host===me?<button className="primary" onClick={()=>s.code?send('start'):local()}>Chơi lại</button>:<p>Chờ chủ phòng mở trận mới.</p>):<>
 <small className="keys-only">WASD di chuyển · Space nhảy · E giữ neo{!s.code?' · P/Esc tạm dừng':''}{s.pair?' · P2: ↑↓←→, Enter, Shift phải':''}</small>
 <p className="keys-only">Thả phím hướng rồi nhảy để tới vòng vàng. Chờ đồng đội bắt kịp.</p></>}
 </div>
 <aside className="climbSide">
 <div className="climbTeams">{s.players.map(q=><section key={q.i} style={{borderColor:colors[q.i]}}>{mode===2?q.i%2?'🔴 ':'🔵 ':''}{q.i===me?'★ ':''}{names[q.i]} · Bậc {q.best} · Cứu {q.rescues} {q.anchor?'⚓':''}</section>)}</div>
 <ModeButton disabled={busy} onClick={async()=>{if(phase!=='play'||await askUser('Rời chuyến leo núi?'))s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </aside>
 </div>}
 {phase==='lobby'&&<ModeButton disabled={busy} onClick={async()=>{s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>}
 </main>
}
