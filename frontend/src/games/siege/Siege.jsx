import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import GameSelect from '../../ui/GameSelect.jsx'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {askUser} from '../../ask'

import {maps,start,play,team,hp,ammo,bot,total,notes} from './rules.mjs'
import {mount} from './scene'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import win from '../memory/audio/win.mp3'
import miss from '../memory/audio/miss.mp3'
import './siege.css'
const sounds={flip,win,miss}

const path='may-ban-da'
export default function Siege({player}){
 const [mode,choose]=useState(0),[id,select]=useState(1),[code,type]=useState(()=>startCode('siege'))
 const [screen,show]=useState(code?'online':'menu'),[room,set]=useState(null)
 const [error,warn]=useState(''),[busy,wait]=useState(false)
 const [difficulty,skill]=useState(1),[round,replay]=useState(0)
 const seq=useRef(0),request=useRef()
 function menu(){
  seq.current++;show('menu');set(null);type('');warn('');wait(false)
  holdSeat('siege','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(busy)return
  const token=++seq.current
  if(op!=='sync')wait(true)
  try{
   const data={mode:id,code,...patch}
   const r=op==='quick'?await joinAny('siege',data):await post('siege/'+op,data)
   if(seq.current!==token)return
   if(r.left)return menu()
   if(!room){
    holdSeat('siege',r.me<0?'':r.code);type(r.code)
    history.replaceState(null,'','/'+path+'?phong='+r.code)
   }
   set(r);warn('')
  }catch(e){
   if(token!==seq.current)return
   if([403,404].includes(e.status)){menu();show('online')}
   warn(errorText(e))
  }finally{if(token===seq.current)wait(false)}
 }
 request.current=send
 useEffect(()=>{if(code)send('join');return ()=>{seq.current++}},[])
 useEffect(()=>{
  if(!room)return
  let stop=false,t
  async function poll(){
   const live=room.game?.phase==='play'
   await request.current('sync')
   if(!stop)t=setTimeout(poll,live?480:850)
  }
  t=setTimeout(poll,50)
  return ()=>{stop=true;clearTimeout(t)}
 },[room?.code,room?.game?.phase,room?.game?.match])
 if(screen==='menu')return <StartScreen path={path} start={()=>show(mode===2?'online':'solo')}>
  <Choices title="Chế độ" value={mode} onChange={choose} options={[[0,'Đấu máy'],[1,'Cùng máy'],[2,'Online']]}/>
  <GameSelect label="Chiến trường" value={id} onChange={select} options={maps.map((m,i)=>[i+1,(i+1)+' · '+m])}/>
  {notes(id)&&<p>{notes(id)}</p>}
  {mode===0&&<Choices title="Độ khó" value={difficulty} onChange={skill} options={[[0,'Dễ'],[1,'Vừa'],[2,'Khó']]}/>}
  {mode===2&&<p>1 đấu 1 · 2 đấu 2 · 4 đấu 4</p>}
 </StartScreen>
 const alert=error&&<p role="alert">{error}</p>
 if(screen==='online'&&!room)return <main className="sg-game"><h2>Máy bắn đá công thành</h2><FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 const {me,host,names,game:g}=room||{}
 async function leave(){
  if((!room||me>=0)&&g?.phase!=='end'&&!await askUser(room?'Rời trận công thành?':'Dừng trận công thành?'))return
  if(room&&me>=0)send('leave')
  else menu()
 }
 if(room&&!g)return <main className="sg-game"><h2>Phòng {code}</h2>{alert}
  <Invite code={code} path={path} people={names} host={host} me={me} size={8} busy={busy} rules={[[ 'Địa điểm',maps[room.mode-1] ]]}/>
  <p>{names.map((n,i)=>team[i%2]+" · "+n).join(" / ")}</p>
  {me===host?<button className="primary" disabled={busy||![2,4,8].includes(names.length)} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
  <ModeButton onClick={leave}>Rời phòng</ModeButton></main>
 return <main className="sg-game">{alert}
 <Battle key={g?code+':'+g.match:round} {...{id,mode,difficulty,g,me,names,busy,leave,code}}
 host={host===me} sync={room?.now} fire={d=>send('move',d)} again={()=>g?send('start'):replay(round+1)}/>
 </main>
}
function Battle({id,mode,difficulty,g:server,me,names,busy,leave,code,host,sync,fire,again}){
 const [local,set]=useState(()=>start(id,2,Date.now()))
 const g=server||local
 const [target,aim]=useState([{angle:41,power:76,type:0},{angle:41,power:76,type:0}])
 const [now,time]=useState(()=>sync||Date.now()),canvas=useRef(),state=useRef()
 const sound=useGameSounds('siege:sound',sounds)
 const flying=now<g.ready,ended=g.phase==='end'&&!flying
 const s=g.turn%2,botTurn=!server&&!mode&&g.turn===1
 const active=!ended&&!flying&&!busy&&(server?me===g.turn:!botTurn)
 const d={...target[s],rev:g.rev,match:g.match}
 if(!g.stock[s][d.type]||g.ice[s])d.type=0
 function change(patch){aim(v=>v.map((old,i)=>i===s?{...old,...patch}:old))}
 function shoot(){
  if(!active)return
  sound.play('flip')
  if(server)fire(d)
  else{const next=structuredClone(g);if(play(next,g.turn,d,Date.now()))set(next)}
 }
 useEffect(()=>{
  if(!botTurn||flying||ended)return
  const t=setTimeout(()=>{
   const next=structuredClone(g)
   if(play(next,g.turn,bot(g,difficulty),Date.now()))set(next)
  },850)
  return ()=>clearTimeout(t)
 },[botTurn,flying,ended,g.rev])
 const offset=useRef(0)
 useEffect(()=>{offset.current=sync?sync-Date.now():0},[sync])
 state.current={g,d}
 useEffect(()=>{
  let raf,last=0
  const draw=mount(canvas.current)
  function loop(){
   const t=Date.now()+offset.current
   const {g,d}=state.current
   if(t-last>=65||last>t){time(t);last=t}
   draw(g,d,t)
   raf=requestAnimationFrame(loop)
  }
  loop()
  return ()=>cancelAnimationFrame(raf)
 },[])
 useEffect(()=>{
  if(!flying&&g.last)sound.play(g.last.loss?'win':'miss')
 },[flying])
 function drag(e){
  if(!active)return
  const el=canvas.current
  if(e.type==='pointerdown')el.setPointerCapture(e.pointerId)
  if(!el.hasPointerCapture(e.pointerId))return
  const r=el.getBoundingClientRect(),k=Math.min(r.width/100,r.height/36)
  const dx=Math.abs((e.clientX-r.x-r.width/2)/k+(s?-32:32)),dy=(r.height*.83-e.clientY+r.y)/k-4
  change({angle:Math.min(75,Math.max(10,Math.round(Math.atan2(dy,dx)*180/Math.PI))),
   power:Math.min(100,Math.max(25,Math.round(Math.hypot(dx,dy)*3.6)))})
 }
 const wind=flying?g.last?.wind:g.wind
 const status=ended?(g.winner===-1?'Hòa trận':'Đội '+team[g.winner]+' thắng!'):flying?'Đang bắn…':botTurn?'Máy đang ngắm…':server?(me===g.turn?'Đến lượt bạn':names[g.turn]+' đang ngắm'):'Lượt đội '+team[s]
 return <>
 <div className="sg-bar">
 {[0,1].map(k=><div key={k} className={'sg-side sg-'+k}><b>{team[k]} · {hp(g,k)}/{total(g)} {g.ice[k]?'❄':''}</b>
 <div><i style={{width:hp(g,k)/total(g)*100+'%'}}/></div></div>)}
 <strong>Gió {wind<0?'←':wind>0?'→':'·'} {Math.abs(wind)}</strong>
 </div>
 <section className="sg-field">
 <canvas ref={canvas} onPointerDown={drag} onPointerMove={drag} aria-label="Kéo để chỉnh góc và lực bắn"/>
 {ended&&<div className="sg-end"><b>{status}</b>{(!server||host)&&<button disabled={busy} onClick={again}>Chơi lại</button>}</div>}
 </section>
 <div className="sg-info"><b role="status">{status}</b>
 {server&&<span>#{code} · {Math.min(35,Math.max(0,Math.ceil((g.until-now)/1000)))}s</span>}
 <span>{g.rev}/32 phát</span>
 {g.last&&!flying&&<span>{g.last.loss?'−'+g.last.loss+' khối':'Trượt'}</span>}
 <SoundButton sound={sound}/></div>
 {!ended&&<>
 <div className="sg-ammo">{ammo.map((name,i)=><button key={i} disabled={!active||!g.stock[s][i]||(g.ice[s]&&i!==0)}
 aria-pressed={i===d.type} onClick={()=>change({type:i})}>{name} {i?g.stock[s][i]:'∞'}</button>)}</div>
 <div className="sg-aim">
 <label>Góc {d.angle}°<input type="range" min="10" max="75" disabled={!active} value={d.angle} onChange={e=>change({angle:+e.target.value})}/></label>
 <label>Lực {d.power}%<input type="range" min="25" max="100" disabled={!active} value={d.power} onChange={e=>change({power:+e.target.value})}/></label>
 <button className="primary" disabled={!active} onClick={shoot}>Bắn</button>
 </div></>}
 <ModeButton disabled={busy} onClick={leave}>{server?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </>
}
