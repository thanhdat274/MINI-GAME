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
import {modes,maps,classes,weapons,side,start,advance,input,tint} from './rules.mjs'
import {draw} from './draw.mjs'
import './stick.css'

const soundFiles={flip,match,miss,win}

const path='dau-truong-nguoi-que'
const controls={KeyA:[0,1],KeyD:[0,2],KeyW:[0,4],KeyF:[0,8],KeyG:[0,16],ArrowLeft:[1,1],ArrowRight:[1,2],ArrowUp:[1,4],KeyK:[1,8],KeyL:[1,16]}
const options=list=>list.map((label,i)=>[i,label])
function read(){
 try{return JSON.parse(localStorage.getItem('stick-progress'))||{stars:0,seen:[]}}catch{return {stars:0,seen:[]}}
}
function Fighters({stars,skin,choose,title}){
 return <div className="stickHeroes"><b>{title} · ⭐ {stars}</b>
 {classes.map(([name,skill,desc,need],i)=><button key={i} disabled={stars<need} aria-pressed={i===skin} onClick={()=>choose(i)}>{name}<small>{stars<need?'🔒 '+need+' ⭐':skill}</small></button>)}
 <small>{classes[skin][2]}</small></div>
}
function Settings({values,set}){
 return <>
 <Choices title="Luật đấu" options={options(modes)} value={values.mode} onChange={mode=>set({mode})}/>
 <Choices title="Sân đấu" options={options(maps)} value={values.map} onChange={map=>set({map})}/>
 <Choices title="Số đấu sĩ tối thiểu · Máy bù chỗ trống" options={[2,4,6,8].map(n=>[n,n+''])} value={values.size} onChange={size=>set({size})}/>
 </>
}
function Stage({game,clock,change,localTwo}){
 const canvas=useRef()
 useEffect(()=>{
  let frame
  function render(){
   const g=game.current
   if(!g?.fighters)return
   const now=clock()
   if(g.code&&g.phase==='play'){
    const copy=structuredClone(g)
    advance(copy,Math.min(now,g.at+320));draw(canvas.current,copy,now)
   }else draw(canvas.current,g,now)
   if(g.phase!=='end')frame=requestAnimationFrame(render)
  }
  render()
  function press(e){
   const keys=controls[e.code]
   if(!keys||e.target.closest('input,dialog,textarea')||game.current?.phase!=='play')return
   e.preventDefault()
   if(!e.repeat)change(localTwo?keys[0]:0,keys[1],e.type==='keydown')
  }
  const reset=()=>{change(0,31,false);change(1,31,false)}
  window.addEventListener('keydown',press);window.addEventListener('keyup',press)
  window.addEventListener('blur',reset)
  return ()=>{
   cancelAnimationFrame(frame);window.removeEventListener('keydown',press);window.removeEventListener('keyup',press)
   window.removeEventListener('blur',reset)
  }
 },[])
 return <canvas ref={canvas} width="960" height="540" aria-label="Sàn đấu người que"/>
}
export default function Stick(){
 const sound=useGameSounds('stick:sound',soundFiles)
 const [code,room]=useState(()=>startCode('stick'))
 const [page,go]=useState(code?'enter':'menu'),[kind,choose]=useState('solo')
 const [config,setup]=useState({mode:0,map:0,size:4})
 const [skin,wear]=useState(0),[other,wearOther]=useState(0),[stars,reward]=useState(()=>read().stars)
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false),[paused,setPaused]=useState(false)
 const game=useRef(null),offset=useRef(0),seq=useRef(0),pending=useRef(false),request=useRef(),held=useRef([0,0]),pauseAt=useRef(0)
 const clock=()=>Date.now()+offset.current
 const localTwo=kind==='pair'&&page==='menu'
 function togglePause(){
  if(!s||s.code||s.phase!=='play')return
  setPaused(p=>{
   if(!p){pauseAt.current=Date.now();held.current=[0,0];return true}
   const dt=Date.now()-pauseAt.current
   if(game.current)game.current.at+=dt
   return false
  })
 }
 function menu(){
  setPaused(false)
  seq.current++;game.current=null;held.current=[0,0];set(null);go('menu');wait(false);pending.current=false
  holdSeat('stick','');room('');warn('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 function update(g,previous=game.current?.phase){
  if(g.match!==game.current?.match)held.current=[0,0]
  if(g.phase==='end'&&previous==='play'){
   const data=read(),key=g.begin+'-'+(g.code||'local')
   if(!data.seen.includes(key)){
    const win=g.winner===side(g,g.me)||localTwo&&g.winner===side(g,1)
    data.stars+=win?3:1;data.seen=[key,...data.seen.slice(0,60)]
    try{localStorage.setItem('stick-progress',JSON.stringify(data))}catch{}
    reward(data.stars)
   }
  }
  game.current=g;set({...g})
 }
 function local(){
  const {size,mode,map}=config
  const ids=Array.from({length:size},(_,i)=>i),bots=ids.slice(localTwo?2:1)
  offset.current=0;held.current=[0,0];setPaused(false)
  update({...start(size,mode,map,ids.map(i=>i===0?skin:localTwo&&i===1?other:i%4),bots,Date.now()),me:0,host:0,names:ids.map(i=>bots.includes(i)?'Máy '+(i+1):'Người '+(i+1))})
 }
 async function send(op,patch={}){
  if(pending.current)return
  const g=game.current,id=++seq.current
  if(op!=='sync'){pending.current=true;wait(true)}
  try{
   const data={code,skin,mode:g?.mode??config.mode,map:g?.map??config.map,size:g?.size??config.size,match:g?.match,keys:held.current[0],...patch}
   const r=op==='quick'?await joinAny('stick',data):await post('stick/'+op,data)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!g){room(r.code);holdSeat('stick',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   offset.current=r.now-Date.now();update(r);warn('')
  }catch(e){
   if(id!==seq.current)return
   if(!g||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(id===seq.current){pending.current=false;wait(false)}}
 }
 request.current=send
 function change(seat,mask,down){
  const g=game.current
  if(!g||g.phase!=='play'||seat&&!localTwo)return
  const k=held.current
  k[seat]=down?k[seat]|mask:k[seat]&~mask
  input(g,seat?1:g.me,k[seat])
  if(g.code)request.current('sync')
 }
 useEffect(()=>{if(page==='enter'&&!game.current)send('join')},[page])
 useEffect(()=>{
  if(!s||s.code||s.phase!=='play')return
  const onKey=e=>{
   if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.target.closest('input,dialog,textarea')){
    e.preventDefault();togglePause()
   }
  }
  const onHide=()=>{if(document.hidden)setPaused(p=>{if(!p){pauseAt.current=Date.now();held.current=[0,0]}return true})}
  const onModal=e=>{if(e.detail?.open)setPaused(p=>{if(!p){pauseAt.current=Date.now();held.current=[0,0]}return true})}
  window.addEventListener('keydown',onKey);document.addEventListener('visibilitychange',onHide);window.addEventListener('choivui:modal',onModal)
  return ()=>{window.removeEventListener('keydown',onKey);document.removeEventListener('visibilitychange',onHide);window.removeEventListener('choivui:modal',onModal)}
 },[s?.code,s?.phase])
 useEffect(()=>{
  if(!s)return
  if(!s.code){
   if(s.phase!=='play'||paused)return
   const timer=setInterval(()=>{
    const g=game.current
    if(!g)return
    input(g,0,held.current[0])
    if(localTwo)input(g,1,held.current[1])
    const prev=g.phase
    if(advance(g,clock()))update(g,prev)
   },25)
   return ()=>clearInterval(timer)
  }
  let stop=false,t
  async function poll(){
   await request.current('sync')
   if(!stop)t=setTimeout(poll,s.phase==='play'?115:950)
  }
  t=setTimeout(poll,120)
  return ()=>{stop=true;clearTimeout(t)}
 },[s?.code,s?.phase,paused])
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="stickGame"><h2>Đấu trường người que</h2>
 <FindRoom code={code} type={room} busy={busy} request={send} back={menu}>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 if(!s)return <StartScreen path={path} start={()=>kind==='online'?go('online'):local()}>
 <Choices title="Cách chơi" value={kind} onChange={choose} options={[['solo','Đấu máy'],['pair','Chung phím'],['online','Online']]}/>
 <Settings values={config} set={patch=>setup({...config,...patch})}/>
 <Fighters stars={stars} skin={skin} choose={wear} title="Đấu sĩ của bạn"/>
 {localTwo&&<Fighters stars={stars} skin={other} choose={wearOther} title="Người 2"/>}
 </StartScreen>
 const {phase,mode,map,names,host,me,winner}=s
 const p=s.fighters?.[me]
 return <main className="stickGame">
 {error&&<p role="alert">{error}</p>}
 {phase==='lobby'?<>
 <h2>Phòng {s.code}</h2>
 <Invite code={s.code} path={path} people={names.map((name,i)=>({name,tag:mode===1&&['Đội đỏ','Đội xanh'][i%2]}))} host={host} me={me} size={8} busy={busy} change={host===me?v=>send('configure',v):undefined}
  rules={[['Luật đấu',mode,options(modes),'mode'],['Sân đấu',map,options(maps),'map'],['Đấu sĩ tối thiểu',s.size,[2,4,6,8].map(n=>[n,n+' người']),'size'],['Vũ khí trên sân',(Math.max(s.size,names.length)>4?6:4)+' chỗ · theo số người']]} note="Thiếu người thì máy bù chỗ trống."/>
 {host===me?
 <button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
 </>:<>
 <div className="stickHud"><b>{modes[mode]} · {maps[map]}</b><div style={{display:'flex',gap:6,alignItems:'center'}}><b>⏱ {Math.ceil(90-s.tick/40)}s</b>{!s.code&&phase==='play'&&<button type="button" onClick={togglePause} aria-label={paused?'Tiếp tục':'Tạm dừng'}>{paused?'▶':'Ⅱ'}</button>}<SoundButton sound={sound}/></div></div>
 <div className="stickStageWrap">
  <Stage key={s.begin} {...{game,clock,change,localTwo}}/>
  {paused&&phase==='play'&&<div className="stickPause" role="status"><h2>Tạm dừng</h2><button className="primary" onClick={togglePause}>Tiếp tục (P)</button></div>}
 </div>
 {phase==='end'?<>
 <h2>{winner<0?'Hòa trận!':'🏆 '+(mode===1?['Đội đỏ','Đội xanh'][winner]:names[winner])+' thắng!'}</h2>
 <p>⭐ {stars} sao · Đổi chế độ để chọn nhân vật</p>
 {host===me?<button className="primary" onClick={()=>s.code?send('start'):local()}>Chơi lại</button>:<p>Đợi chủ phòng mở ván tiếp theo…</p>}
 </>:<>
 <div className={'stickPads'+(localTwo?' two':'')}>{(localTwo?[0,1]:[0]).map(seat=>{
  const f=s.fighters?.[seat]||p
  return <div key={seat} className="stickPad">{localTwo&&<span className="stickPadLabel">P{seat+1}</span>}{[[1,'←'],[2,'→'],[4,'Nhảy'],[8,'Đánh'],[16,f.skill>s.tick?Math.ceil((f.skill-s.tick)/40)+'s':classes[f.hero][1]]].map(([bit,label])=>
   <button key={bit} disabled={paused} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);change(seat,bit,true)}} onLostPointerCapture={()=>change(seat,bit,false)}>{label}</button>)}</div>
 })}</div>
 <p>{localTwo?'P1 · A D W F G　|　P2 · ← → ↑ K L · P/Esc tạm dừng':'A/D hoặc ←/→ di chuyển · W/↑ nhảy đôi · F/K đánh · G/L kỹ năng · P/Esc tạm dừng'}</p>
 </>}
 <div className="stickList">{s.fighters.map(b=><div key={b.i} style={{borderColor:tint(s,b),opacity:b.lives?1:.58}}>
 <b>{b.i+1}. {names[b.i]} {me===b.i?'★':''}</b>
 <small>{b.lives?'♥ '+b.hp+' · '+b.lives+' mạng':'Đã loại'} · {b.ko} KO</small>
 <small>{weapons[b.weapon]} {b.ammo||''} · {classes[b.hero][1]} {b.skill>s.tick?Math.ceil((b.skill-s.tick)/40)+'s':''}</small>
 </div>)}</div>
 </>}
 <ModeButton onClick={async()=>{if(phase!=='play'||await askUser('Rời trận đấu?'))s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </main>
}
