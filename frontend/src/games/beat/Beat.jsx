import React,{useState,useRef,useEffect} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {start,advance,charts,maps,levels,keys,tap,grade} from './rules.mjs'
import {songs} from './songs.mjs'
import {render,RATE} from './synth.mjs'
import track from './neon.wav'
import './beat.css'

const path='dai-chien-am-nhac',sizes=[2,4,6,8].map(n=>[n,n+' người'])
const modes=levels.map((v,i)=>[i,v]),tracks=songs.map((s,i)=>[i,s.name,s.bpm+' BPM'])
function Stage({g,offset,queue,context,load,unlock,exit,replay}){
 const chart=charts[g.map][g.mode],me=g.me,local=useRef(g.code?{...g.players[me]}:g.players[me]).current
 const [time,setTime]=useState(-4000),[msg,show]=useState(null),[muted,mute]=useState(false)
 const [silent,notify]=useState(context.current?.state!=='running'),[paused,pause]=useState(false)
 const gain=useRef(),freeze=useRef(0),state=useRef(g)
 state.current=g
 const clock=()=> (freeze.current||Date.now())+offset.current-state.current.begin
 function hit(lane){
  const t=clock()
  if(t<0||t>48000||paused||g.phase!=='play'||document.querySelector('dialog[open]'))return
  const label=tap(local,chart,lane,t)
  if(g.code)queue.current.push({lane,t})
  show({label,lane,t})
 }
 function toggle(){
  if(g.code)return
  if(freeze.current){g.begin+=Date.now()-freeze.current;g.paused=false;freeze.current=0}
  else {freeze.current=Date.now();g.paused=true}
  pause(!!freeze.current)
 }
 useEffect(()=>{
  if(paused||g.phase==='end')return
  let dead=false,source,frame
  async function play(){
   if(context.current?.state!=='running'){notify(true);return}
   try{
    const ctx=context.current,audio=await load(g.map)
    if(dead||clock()>=48000)return
    source=ctx.createBufferSource();source.buffer=audio
    gain.current=ctx.createGain();gain.current.gain.value=muted?0:1
    source.connect(gain.current).connect(ctx.destination)
    const t=clock()/1000
    source.start(ctx.currentTime+Math.max(0,-t),Math.max(t,0))
   }catch{notify(true)}
  }
  play()
  function draw(){
   const t=clock()
   while(chart[local.index]?.t<t-155){grade(local,0);show({label:'Miss',t})}
   setTime(t)
   frame=requestAnimationFrame(draw)
  }
  draw()
  return ()=>{dead=true;cancelAnimationFrame(frame);source?.stop();gain.current?.disconnect()}
 },[paused,g.phase,silent])
 useEffect(()=>{
  const press=e=>{
   const lane=keys.indexOf(e.key.toUpperCase())
   if(!e.repeat&&lane!==-1){e.preventDefault();hit(lane)}
   if(!e.repeat&&e.code==='KeyP'&&g.phase==='play')toggle()
  }
  window.addEventListener('keydown',press)
  return ()=>window.removeEventListener('keydown',press)
 })
 const end=g.phase==='end',mine=end?g.players[me]:local
 const order=g.players.map((p,i)=>({...((i===me)?mine:p),i})).sort((a,b)=>b.score-a.score)
 return <div className="bt-layout">
 <section className="bt-track">
 <header><b>{maps[g.map]} · {levels[g.mode]}</b><b>{Math.max(0,Math.ceil((48000-Math.max(0,time))/1000))}s</b>
 {!g.code&&!end&&<button onClick={toggle}>{paused?'Tiếp tục':'Tạm dừng'}</button>}
 <SoundButton sound={{enabled:!muted&&!silent,toggle:async()=>{
  if(silent){await unlock();notify(false);mute(false)}
  else{if(gain.current)gain.current.gain.value=muted?1:0;mute(!muted)}
 }}}/></header>
 <div className="bt-field">
 {keys.map((k,i)=><button key={k} aria-label={'Làn '+k} style={{'--tone':['#42eeef','#bd91ff','#ff6da9','#ffd45c'][i]}} onPointerDown={e=>{e.preventDefault();hit(i)}} className={msg?.lane===i&&time-msg.t<135?'lit':''}>
 {chart.map((n,j)=>n.lane===i&&j>=mine.index&&n.t-time<1900?<i key={j} style={{top:(84-(n.t-time)*.052)+'%'}}/>:null)}
 <b>{k}</b></button>)}
 <div className="bt-fx">{time<0?Math.ceil(-time/1000):paused?'Tạm dừng':time>=48000?'Chốt điểm…':msg&&time-msg.t<360?msg.label:''}
 {mine.combo>1&&<small>×{mine.combo} combo</small>}</div>
 {silent&&!end&&<button className="bt-enable" onClick={async()=>{await unlock();notify(false)}}>♫ Bật nhạc</button>}
 {end&&<div className="bt-result"><h2>{g.winner<0?'Đồng hạng':g.winner===me?'Bạn thắng!':g.names[g.winner]+' thắng!'}</h2><strong>{mine.score} điểm</strong><p>{mine.perfect} Perfect · Combo tốt nhất {mine.best}<br/>{mine.miss} nốt trượt</p>{g.host===me?<button className="primary" onClick={replay}>Chơi lại</button>:'Chờ chủ phòng'}</div>}
 </div>
 </section>
 <aside><strong>🏆 Bảng điểm</strong>{order.map((p,j)=><div key={p.i} className={p.i===me?'bt-me':''}><span>{j+1}. {g.names[p.i]}</span><b>{p.score}</b></div>)}<p>Nhấn D F J K hoặc chạm làn khi nốt đến vạch sáng.</p></aside>
 <ModeButton onClick={exit}>{g.code?'Rời phòng':'Đổi chế độ'}</ModeButton>
 </div>
}

export default function Beat(){
 const [code,room]=useState(()=>startCode('beat')),[online,choose]=useState(false),[page,go]=useState(code?'enter':'menu')
 const [mode,difficulty]=useState(1),[size,count]=useState(2),[g,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const [map,pick]=useState(0)
 const context=useRef(),buffers=useRef({}),offset=useRef(0),queue=useRef([]),serial=useRef(0),request=useRef()
 // Neon là tệp ghi sẵn, các bài khác tổng hợp dần từng đoạn ngắn để máy không đứng hình.
 async function make(map){
  if(!map)return fetch(track).then(r=>r.arrayBuffer()).then(b=>context.current.decodeAudioData(b))
  const job=render(map)
  let step=job.next(),from=performance.now()
  while(!step.done){
   if(performance.now()-from>9){await new Promise(r=>setTimeout(r));from=performance.now()}
   step=job.next()
  }
  const audio=new AudioBuffer({length:step.value.length,sampleRate:RATE})
  audio.copyToChannel(step.value,0)
  return audio
 }
 const load=map=>buffers.current[map]??=make(map)
 async function unlock(map){
  const ctx=context.current??=new AudioContext()
  if(map!==undefined)load(map).catch(()=>{delete buffers.current[map]})
  await ctx.resume()
 }
 useEffect(()=>()=>{context.current?.close()},[])
 // Soạn sẵn bài vừa chọn để vào ván là có nhạc ngay.
 useEffect(()=>{if(g?.map??map)load(g?.map??map)},[map,g?.map])
 function menu(){
  serial.current++;set(null);room('');go('menu');holdSeat('beat','');warn('');wait(false)
  history.replaceState(null,'','/'+path)
 }
 function solo(){
  unlock(map);offset.current=0
  const ids=Array.from({length:size},(_,i)=>i)
  set({...start(size,mode,map,ids.slice(1),Date.now()),seed:Date.now(),names:ids.map(i=>i?'Máy '+i:'Bạn'),me:0,host:0})
 }
 async function send(op,patch={}){
  if(busy)return
  if(op!=='sync')wait(true)
  const stamp=Date.now(),id=++serial.current,hits=queue.current.slice(0,24)
  try{
   const data={code,mode:g?.mode??mode,size:g?.size??size,map:g?.map??map,match:g?.match,hits,...patch}
   const r=op==='quick'?await joinAny('beat',data):await post('beat/'+op,data)
   if(id!==serial.current)return
   if(r.left)return menu()
   if(!g){room(r.code);holdSeat('beat',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   if(g?.begin!==r.begin||!g||r.phase==='lobby'){offset.current=r.now-(stamp+Date.now())/2;queue.current=[]}
   else if(op==='sync')queue.current.splice(0,hits.length)
   set(r);warn('')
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
    if(g.paused)return
    if(advance(g,Date.now())&&g.phase==='end')set({...g})
   },70)
   return ()=>clearInterval(timer)
  }
  let stop=false,t
  async function poll(){await request.current('sync');if(!stop)t=setTimeout(poll,g.phase==='play'?260:750)}
  t=setTimeout(poll,100)
  return ()=>{stop=true;clearTimeout(t)}
 },[g?.code,g?.phase,g?.match])
 if(!g&&page==='enter')return <Entering/>
 if(!g&&page==='menu')return <StartScreen path={path} start={()=>{unlock(map);online?go('online'):solo()}}>
 <Choices title="Cách chơi" options={[[false,'Đấu máy'],[true,'Online · 2–8']]} value={online} onChange={choose}/>
 <Choices title="Bài nhạc" options={tracks} value={map} onChange={pick}/>
 <Choices title="Độ khó" options={modes} value={mode} onChange={difficulty}/>
 <Choices title="Số người · Máy bù chỗ" options={sizes} value={size} onChange={count}/>
 </StartScreen>
 return <main className="bt-game">
 {error&&<p role="alert">{error}</p>}
 {!g?<FindRoom code={code} type={room} busy={busy} request={send} back={menu}/>:g.phase==='lobby'?<>
 <h2>Phòng {g.code}</h2>
 <Invite code={g.code} path={path} people={g.names.map(name=>({name}))} host={g.host} me={g.me} size={8} busy={busy} change={g.host===g.me?v=>send('configure',v):undefined}
 rules={[['Bài nhạc',g.map,tracks.map(t=>t.slice(0,2)),'map'],['Độ khó',g.mode,modes,'mode'],['Số người',g.size,sizes,'size']]} note="Máy sẽ bù chỗ trống."/>
 {g.host===g.me?<button className="primary" disabled={busy||g.names.length<2} onClick={()=>{unlock(g.map);send('start')}}>Bắt đầu trận</button>:<button onClick={async()=>{await unlock(g.map);warn('Đã bật nhạc · Chờ chủ phòng')}}>♫ Bật nhạc trước trận</button>}
 <ModeButton onClick={()=>send('leave')}>Rời phòng</ModeButton>
 </>:<Stage key={g.match+':'+g.seed} {...{g,offset,queue,context,load,unlock}} exit={async()=>{if(g.phase==='end'||await askUser('Rời trận đấu?'))g.code?send('leave'):menu()}} replay={()=>g.code?send('start'):solo()}/>}
 </main>
}
