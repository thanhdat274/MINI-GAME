import React,{useRef,useState,useEffect} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import flip from '../memory/audio/flip.mp3'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {levels,maps,labels,arrows,clue,start,advance,input,snapshot} from './rules.mjs'
import './defuse.css'

const path='biet-doi-go-bom',sizes=[2,3,4,5,6].map(n=>[n,n+' người'])
const modes=levels.map((v,i)=>[i,v]),roles=maps.map((v,i)=>[i,v])
const sounds={match,miss,win,flip}
const instructions=['Chạm bốn số theo chỉ dẫn.','Từ ô 5, đi theo mũi tên. Chọn ô cuối.','Đọc dãy mẫu từ trái sang phải rồi chọn hình theo vị trí.','Xoay hướng mẫu theo chỉ dẫn. Chọn hướng mới.']
function Clock({g,offset}){
 const [,tick]=useState(0)
 useEffect(()=>{
  if(g.paused||g.phase==='end')return
  const timer=setInterval(()=>tick(v=>v+1),200)
  return ()=>clearInterval(timer)
 },[g.phase,g.paused])
 const now=g.paused||g.endedAt||Date.now()+offset.current
 const s=Math.max(0,Math.ceil((g.deadline-now)/1000))
 const pad=n=>String(n).padStart(2,'0')
 return <strong className={'df-clock'+(s<=20?' df-urgent':'')}>{pad(Math.floor(s/60))}:{pad(s%60)}</strong>
}
function Panel({g,command,busy,sound}){
 const {panel,kind}=g
 const [values,choose]=useState([])
 const length=kind%2?1:4
 function select(i){
  if(busy||g.paused)return
  sound.play('flip')
  choose(old=>length===1?[i]:old.includes(i)?old.filter(v=>v!==i):[...old,i])
 }
 useEffect(()=>{
  function key(e){
   if(e.repeat||document.querySelector('dialog[open]')||e.target.closest('input,textarea,dialog'))return
   const i=kind===3?['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.code):panel.items.indexOf(Number(e.key))
   if(i>=0){e.preventDefault();select(i)}
   if(e.key==='Backspace'){e.preventDefault();choose(old=>old.slice(0,-1))}
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 })
 return <>
 <p>{instructions[kind]}</p>
 {kind===2&&<div className="df-strip">Mẫu　{panel.strip.join('　')}</div>}
 {kind===3&&<div className="df-strip">Hướng mẫu　{arrows[panel.direction]}</div>}
 <div className={'df-keys'+(kind===1?' df-grid':'')}>
 {panel.items.map((item,i)=><button key={i} type="button" aria-pressed={values.includes(i)} onClick={()=>select(i)} disabled={busy}>
 {item}{values.includes(i)&&length>1&&<sup>{values.indexOf(i)+1}</sup>}</button>)}
 </div>
 <div className="df-actions">
 <button disabled={!values.length||busy} onClick={()=>choose([])}>Xóa</button>
 <button className="df-primary" disabled={!g.reply||values.length!==length||busy} onClick={()=>command({type:'answer',values})}>Xác nhận</button>
 </div>
 </>
}
function Stage({g,offset,command,pause,sound,busy,exit,replay}){
 const end=g.phase==='end',op=g.me===g.operator
 const who=i=>i===g.me?'Bạn':g.names[i]
 const bot=g.bots.includes(g.operator)
 return <div className="df-console">
 <div className="df-hud">
 <div><b>Khóa {Math.min(g.round+1,g.total)}/{g.total}</b>
 <div className="df-bars">{Array.from({length:g.total},(_,i)=><i key={i} className={i<g.round?'done':i===g.round?'current':''}/>)}</div></div>
 <Clock g={g} offset={offset}/>
 <div className="df-options"><b>Lỗi {g.errors}/3</b>
 {!g.code&&!end&&<button aria-label={g.paused?'Tiếp tục':'Tạm dừng'} onClick={pause}>{g.paused?'▶':'Ⅱ'}</button>}
 <SoundButton sound={sound}/></div>
 </div>
 {end?<div className="df-end"><strong>{g.winner===0?'✓':'!'}</strong><h2>{g.winner===0?'Gỡ bom thành công!':g.errors===3?'Đã sai ba lần':'Hết giờ!'}</h2>
 <p>Mở được {g.round}/{g.total} khóa · {g.errors} lỗi</p>
 {g.host===g.me?<button className="df-primary" disabled={busy} onClick={replay}>Chơi lại</button>:<p>Chờ chủ phòng mở ván mới</p>}
 </div>:g.paused?<div className="df-end"><h2>Tạm dừng</h2><button className="df-primary" onClick={pause}>▶ Tiếp tục</button></div>:
 <div className="df-work">
 <section className="df-terminal">
 <div className="df-title"><b>{op?'Bảng điều khiển':'Sổ tay chuyên gia'}</b><span>{labels[g.kind]}</span></div>
 {op?<Panel key={g.round+'-'+g.retry} {...{g,command,busy,sound}}/>:<>
 <p>{g.sent?'Chọn dòng trùng với tín hiệu để gửi chỉ dẫn.':'Chờ người thao tác phát tín hiệu.'}</p>
 <div className="df-book">{g.manual.map(({code,rule},row)=><button key={row} disabled={!g.sent||busy} aria-pressed={g.reply?.rule===rule} onClick={()=>command({type:'hint',row})}>
 <b>{code}</b><span>{clue(g.kind,rule)}</span><strong>{g.reply?.rule===rule?'✓':'↗'}</strong></button>)}</div>
 </>}
 </section>
 <section className="df-radio">
 <div className="df-title"><b>Liên lạc</b><span>{op?'Bạn thao tác':who(g.operator)+' thao tác'}</span></div>
 <div className="df-signal">{g.signal||'— —'}</div>
 {op&&!g.sent&&<button className="df-primary" disabled={busy} onClick={()=>command({type:'send'})}>Phát tín hiệu</button>}
 <div className="df-message" role="status">
 {!!g.retry&&!g.reply&&<strong>Chưa đúng. Kiểm tra lại nhé!</strong>}
 {g.reply?<><small>{who(g.reply.i)} gửi</small><b>{clue(g.kind,g.reply.rule)}</b>{!op&&<small>{bot?'Máy đang thực hiện…':'Chờ xác nhận từ người thao tác'}</small>}</>:g.sent?'Đã phát · Chờ chỉ dẫn':op?'Gửi cặp ký hiệu cho chuyên gia.':'Đang chờ tín hiệu…'}
 </div>
 </section>
 </div>}
 <div className="df-roster">{g.players.map((p,i)=><span key={i} className={i===g.operator&&!end?'df-active':''}>{i===g.me?'★ ':''}{who(i)} · {end?p.solved+' mở / '+p.guided+' hỗ trợ':i===g.operator?'Thao tác':'Chuyên gia'}</span>)}</div>
 <ModeButton onClick={exit}>{g.code?'Rời phòng':'Đổi chế độ'}</ModeButton>
 </div>
}

export default function Defuse(){
 const [code,room]=useState(()=>startCode('defuse')),[online,choose]=useState(false),[page,go]=useState(code?'enter':'menu')
 const [mode,difficulty]=useState(1),[size,count]=useState(2),[g,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const offset=useRef(0),serial=useRef(0),request=useRef(),live=useRef(null)
 const [map,select]=useState(0)
 const sound=useGameSounds('defuse:sound',sounds)
 const audio=useRef(sound)
 audio.current=sound
 function update(next){
  const old=live.current
  if(old?.phase==='play'&&next?.phase==='end')audio.current.play(next.winner===0?'win':'miss')
  else if(next?.round>old?.round)audio.current.play('match')
  else if(next?.errors>old?.errors)audio.current.play('miss')
  else if(next?.reply&&!old?.reply)audio.current.play('flip')
  live.current=next;set(next)
 }
 function pause(){
  const next=structuredClone(live.current)
  if(next.paused){
   const delta=Date.now()-next.paused
   next.begin+=delta;next.deadline+=delta;next.botAt+=delta
   next.paused=0
  }else next.paused=Date.now()
  update(next)
 }
 function command(cmd){
  const current=live.current
  const action={...cmd,round:current.round,retry:current.retry}
  if(current.code)return send('sync',{action})
  const next=structuredClone(current)
  const now=Date.now()
  const changed=advance(next,now)
  if(input(next,0,action,now)||changed)update(next)
 }
 function menu(){
  serial.current++;update(null);room('');go('menu');holdSeat('defuse','');warn('');wait(false)
  history.replaceState(null,'','/'+path)
 }
 function solo(){
  offset.current=0
  const ids=Array.from({length:2},(_,i)=>i)
  update({...start(2,mode,map,ids.slice(1),Date.now()),seed:Date.now(),names:ids.map(i=>i?'Máy '+i:'Bạn'),me:0,host:0})
 }
 async function send(op,patch={}){
  if(busy)return
  if(op!=='sync'||patch.action)wait(true)
  const stamp=Date.now(),id=++serial.current
  try{
   const data={code,mode:g?.mode??mode,size:g?.size??size,map:g?.map??map,match:g?.match,...patch}
   const r=op==='quick'?await joinAny('defuse',data):await post('defuse/'+op,data)
   if(id!==serial.current)return
   if(r.left===true)return menu()
   if(!g){room(r.code);holdSeat('defuse',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   if(g?.begin!==r.begin||!g||r.phase==='lobby'){offset.current=r.now-(stamp+Date.now())/2}
   update(r);warn('')
  }catch(e){if(id===serial.current){if(!g||[403,404].includes(e.status)){menu();go('online')}warn(errorText(e))}}
  finally{if(id===serial.current)wait(false)}
 }
 request.current=send
 useEffect(()=>{if(page==='enter'&&!g)send('join')},[page])
 useEffect(()=>{
  if(!g)return
  if(!g.code){
   if(g.phase==='end')return
   const timer=setInterval(()=>{
    const current=live.current
    if(!current||current.paused||current.code)return
    const next=structuredClone(current)
    if(advance(next,Date.now()))update(next)
   },150)
   return ()=>clearInterval(timer)
  }
  let stop=false,t
  async function poll(){await request.current('sync');if(!stop)t=setTimeout(poll,g.phase==='play'?260:750)}
  t=setTimeout(poll,100)
  return ()=>{stop=true;clearTimeout(t)}
 },[g?.code,g?.phase,g?.match])
 if(!g&&page==='enter')return <Entering/>
 if(!g&&page==='menu')return <StartScreen path={path} start={()=>{online?go('online'):solo()}}>
 <Choices title="Cách chơi" options={[[false,'Cùng bot'],[true,'Online · 2–6']]} value={online} onChange={choose}/>
 <Choices title="Độ khó" options={modes} value={mode} onChange={difficulty}/>
 <Choices title="Vai đầu tiên của bạn" options={roles} value={map} onChange={select}/>
 {online&&<Choices title="Số người · Máy bù chỗ" options={sizes} value={size} onChange={count}/>}
 </StartScreen>
 return <main className="df-game">
 {error&&<p role="alert">{error}</p>}
 {!g?<FindRoom code={code} type={room} busy={busy} request={send} back={menu}/>:g.phase==='lobby'?<>
 <h2>Phòng {g.code}</h2>
 <Invite code={g.code} path={path} people={g.names.map(name=>({name}))} host={g.host} me={g.me} size={6} busy={busy} change={g.host===g.me?v=>send('configure',v):undefined}
 rules={[['Độ khó',g.mode,modes,'mode'],['Vai đầu của chủ phòng',g.map,roles,'map'],['Số người',g.size,sizes,'size']]} note="Đổi người thao tác sau mỗi khóa. Máy bù chỗ trống."/>
 {g.host===g.me?<button className="primary" disabled={busy||g.names.length<2} onClick={()=>{send('start')}}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
 <ModeButton onClick={()=>send('leave')}>Rời phòng</ModeButton>
 </>:<Stage g={g.code?g:{...snapshot(g,0),me:0,host:0,names:g.names,paused:g.paused}} key={g.match+':'+g.seed} {...{offset,command,sound,pause,busy}} exit={async()=>{if(g.phase==='end'||await askUser('Rời trận đấu?'))g.code?send('leave'):menu()}} replay={()=>g.code?send('start'):solo()}/>}
 </main>
}
