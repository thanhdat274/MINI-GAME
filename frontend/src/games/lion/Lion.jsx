import React,{useState,useRef,useEffect} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {outputFor,calmMode} from '../../feedback.mjs'
import {levels,maps,teams,moves,start,input,advance,role,side,total,target,windowMs,goal,judge} from './rules.mjs'
import Parade,{coats} from './Parade'
import track from './drums.wav'
import './lion.css'

const path='mua-lan-ngay-tet',sizes=[[2,'2 · Phối hợp'],[4,'4 · Hai đội'],[6,'6 · Ba đội']]
const modes=levels.map((v,i)=>[i,v]),scenes=maps.map((v,i)=>[i,v])
const buttons=['←','↑','→'],keys={ArrowLeft:0,KeyA:0,Space:1,ArrowUp:1,ArrowRight:2,KeyD:2}

function Stage({g,offset,command,pause,exit,replay,context,buffer,unlock}){
 const me=g.me,r=role(g,me),team=side(g,me),mine=g.troupes[team],end=g.phase==='end'
 const [muted,mute]=useState(false),[silent,notify]=useState(context.current?.state!=='running')
 const [clock,setTime]=useState(()=>(g.paused||Date.now()+offset.current)-g.begin),[feedback,show]=useState(null)
 const action=useRef(),gain=useRef(),jump=useRef({steps:mine.steps,at:-9999})
 const now=()=>(g.paused||Date.now()+offset.current)-g.begin
 const index=t=>Math.max(0,Math.floor((t-500-r*500)/2000))
 const j=index(clock),due=target(j,r)-clock,move=g.chart[j]
 const reduced=calmMode()
 useEffect(()=>{
  if(end||g.paused)return
  let frame,last=-10000,dead=false,source
  function draw(){
   const t=now()
   if(t-last>25){setTime(t);last=t}
   frame=requestAnimationFrame(draw)
  }
  draw()
  async function play(){
   const ctx=context.current
   if(silent||!ctx)return
   try{
    const audio=await buffer.current
    if(dead||now()>=48000)return
    if(!audio){notify(true);return}
    if(ctx.state!=='running'){notify(true);return}
    source=ctx.createBufferSource()
    source.buffer=audio
    gain.current=ctx.createGain();gain.current.gain.value=muted?0:.8
    source.connect(gain.current).connect(outputFor(ctx))
    const t=now()/1000
    source.start(ctx.currentTime+Math.max(-t,0),Math.max(t,0))
   }catch{notify(true)}
  }
  play()
  return ()=>{dead=true;cancelAnimationFrame(frame);source?.stop();gain.current?.disconnect()}
 },[g.begin,g.paused,end,silent])
 useEffect(()=>{
  if(mine.steps>jump.current.steps)jump.current={steps:mine.steps,at:now()}
 },[mine.steps])
 function hit(key){
  const t=Math.round(now()),n=index(t)
  if(end||g.paused||t<0||n>=total||document.querySelector('dialog[open]'))return
  if(feedback?.j===n&&feedback.used||g.players[me].results[n]!=null)return
  const diff=t-target(n,r)
  if(diff< -900){show({j:n,t,text:'Chờ vòng khép lại'});return}
  if(diff>500)return
  const grade=judge(g,me,n,key,t)
  show({j:n,t,used:true,text:grade===2?'Tuyệt đỉnh!':grade?'Đúng nhịp!':key!==g.chart[n]?'Sai động tác':diff<0?'Quá sớm':'Quá muộn'})
  command({j:n,key,t})
 }
 action.current=hit
 useEffect(()=>{
  const press=e=>{
   if(e.target.closest('input,textarea,dialog')||document.querySelector('dialog[open]'))return
   if(keys[e.code]!==undefined&&!end){
    e.preventDefault()
    if(!e.repeat)action.current(keys[e.code])
   }
  }
  window.addEventListener('keydown',press)
  return ()=>window.removeEventListener('keydown',press)
 },[end])
 const progress=Math.min(1,Math.max(0,(clock-jump.current.at)/740))
 const active=Math.abs(due)<=windowMs[g.mode]
 const used=feedback?.j===j&&feedback.used||g.players[me].results[j]!=null
 const latest=feedback&&clock-feedback.t<560
 const summary=g.winner===-1?'Đồng hạng':g.winner===team?'Đội bạn thắng!':g.troupes.length===1?'Chưa đủ số cọc':teams[g.winner]+' thắng!'
 return <div className="ln-play">
 <div className="ln-head"><b>{maps[r]}</b><b>🏮 {mine.steps}/{total}</b><b>{mine.score}đ</b>
 {!g.code&&!end&&<button aria-label={g.paused?'Tiếp tục':'Tạm dừng'} onClick={pause}>{g.paused?'▶':'Ⅱ'}</button>}
 <SoundButton sound={{enabled:!muted&&!silent,toggle:async()=>{
  if(silent){await unlock();notify(false);mute(false)}
  else{if(gain.current)gain.current.gain.value=muted ? .8 : 0;mute(!muted)}
 }}}/></div>
 <div className="ln-stage">
 <Parade team={team} t={{...mine,clock}} progress={progress} kind={g.chart[mine.done-1]} reduced={reduced}/>
 <div className="ln-banner">{g.troupes.length===1?'Mục tiêu '+goal+' cọc':teams[team]} · Chuỗi ×{mine.combo}</div>
 {silent&&!end&&<button className="ln-enable" onClick={async()=>{await unlock();notify(false)}}>Bật trống</button>}
 {(end||g.paused||clock<0)&&<div className="ln-cover">
 <h2>{end?summary:g.paused?'Tạm dừng':maps[r]+' · '+Math.ceil(-clock/1000)}</h2>
 {end?<><p>{mine.steps} cọc · Chuỗi tốt nhất {mine.best} · Bạn đúng {g.players[me].hits}/{total} nhịp</p>
 {g.host===me?<button className="primary" onClick={replay}>Chơi lại</button>:'Chờ chủ phòng'}</>:g.paused?<button className="primary" onClick={pause}>▶ Tiếp tục</button>:<span>{r?'Theo đầu lân sau nửa giây':'Ra động tác trước đuôi lân'}</span>}
 </div>}
 </div>
 {!end&&<>
 <div className="ln-cue">
 <div><b>{j<total?'Cọc '+(j+1)+' · '+moves[move]:'Chốt điểm'}</b>
 <span>{latest?feedback.text:used?'Chờ nhịp sau':active?'NHẤN NGAY':due<0?'Lỡ nhịp':'Chờ vòng khép lại'}</span></div>
 <svg className={active?'ln-ready':''} viewBox="-45 -45 90 90" aria-label="Vòng nhịp">
 <circle r="25" fill="#a52329" stroke="#ffde77" strokeWidth="3"/>
 <circle r={25+Math.min(17,Math.max(0,due)/82)} stroke={active?'#71ffc1':'#fff'} strokeWidth="3" fill="none"/>
 <text textAnchor="middle" y="10" fill="#fff" fontSize="33" fontWeight="900">{buttons[move]}</text>
 </svg>
 <div><b>{maps[1-r]}</b><span>{g.players[me^1].results[j]==null?'Đang chờ':g.players[me^1].results[j]?'Đã đúng ✓':'Lỡ nhịp'}</span></div>
 </div>
 <div className="ln-buttons">{moves.map((m,i)=><button key={m} disabled={!!g.paused||clock<0||j>=total}
 className={i===move&&!used?(active?'ln-strike':'ln-next'):''}
 onPointerDown={e=>{e.preventDefault();hit(i)}} onClick={e=>{if(e.detail===0)hit(i)}}>
 {buttons[i]} {m}<small>{['A','Space','D'][i]}</small></button>)}</div></>}
 <div className="ln-board">{g.troupes.map((q,i)=><section key={i} style={{'--coat':coats[i]}}>
 <b>{teams[i]} · {q.score}đ</b><span>{[2*i,2*i+1].map(k=>(me===k?'Bạn':g.names[k])).join(' + ')}</span></section>)}</div>
 <ModeButton onClick={exit}>{g.code?'Rời phòng':'Đổi chế độ'}</ModeButton>
 </div>
}

export default function Lion(){
 const [code,room]=useState(()=>startCode('lion')),[online,choose]=useState(false),[page,go]=useState(code?'enter':'menu')
 const [mode,difficulty]=useState(1),[size,count]=useState(2),[g,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const offset=useRef(0),serial=useRef(0),request=useRef(),live=useRef(null)
 const outgoing=useRef([]),context=useRef(),buffer=useRef()
 const [map,select]=useState(0),[audioReady,ready]=useState(false)
 async function unlock(){
  if(!window.AudioContext)return
  const ctx=context.current??=new AudioContext()
  buffer.current??=fetch(track).then(res=>res.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).catch(()=>{buffer.current=null;ready(false);return null})
  await ctx.resume()
  ready(ctx.state==='running')
 }
 useEffect(()=>()=>{context.current?.close()},[])
 function update(next){
  if(next?.match!==live.current?.match||!next)outgoing.current=[]
  live.current=next;set(next)
 }
 function pause(){
  const next=structuredClone(live.current)
  if(!next||next.code||next.phase!=='play')return
  if(next.paused){
   const delta=Date.now()-next.paused
   next.begin+=delta;next.paused=false
  }else next.paused=Date.now()
  update(next)
 }
 function command(cmd){
  const current=live.current
  if(current.code){
   outgoing.current.push(cmd)
   request.current('sync')
  }else{
   const next=structuredClone(current)
   if(input(next,0,[cmd],Date.now()))update(next)
  }
 }
 function menu(){
  serial.current++;update(null);room('');go('menu');holdSeat('lion','');warn('');wait(false)
  history.replaceState(null,'','/'+path)
 }
 function solo(){
  unlock();offset.current=0
  const ids=Array.from({length:size},(_,i)=>i)
  update({...start(size,mode,map,ids.slice(1),Date.now()),seed:Date.now(),names:ids.map(i=>i?'Máy '+i:'Bạn'),me:0,host:0})
 }
 async function send(op,patch={}){
  if(busy)return
  if(op!=='sync')wait(true)
  const stamp=Date.now(),id=++serial.current
  try{
   const data={code,mode:g?.mode??mode,size:g?.size??size,map:g?.map??map,match:g?.match,commands:outgoing.current,...patch}
   const r=op==='quick'?await joinAny('lion',data):await post('lion/'+op,data)
   if(id!==serial.current)return
   if(r.left===true)return menu()
   if(!g){room(r.code);holdSeat('lion',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   if(g?.begin!==r.begin||!g||r.phase==='lobby'){offset.current=r.now-(stamp+Date.now())/2}
   if(r.players){
    const player=r.players[r.me]
    outgoing.current=outgoing.current.filter(c=>c.j>=r.done&&player.results[c.j]==null)
   }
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
   },50)
   return ()=>clearInterval(timer)
  }
  let stop=false,t
  async function poll(){await request.current('sync');if(!stop)t=setTimeout(poll,g.phase==='play'?230:750)}
  t=setTimeout(poll,100)
  return ()=>{stop=true;clearTimeout(t)}
 },[g?.code,g?.phase,g?.match])
 if(!g&&page==='enter')return <Entering/>
 if(!g&&page==='menu')return <StartScreen path={path} start={()=>{online?go('online'):solo()}}>
 <Choices title="Cách chơi" options={[[false,'Cùng bot'],[true,'Online · 2–6']]} value={online} onChange={choose}/>
 <Choices title="Độ khó" options={modes} value={mode} onChange={difficulty}/>
 <Choices title="Vai của bạn" options={scenes} value={map} onChange={select}/>
 <Choices title="Số người · Máy bù chỗ" options={sizes} value={size} onChange={count}/>
 </StartScreen>
 return <main className="ln-game">
 {error&&<p role="alert">{error}</p>}
 {!g?<FindRoom code={code} type={room} busy={busy} request={send} back={menu}/>:g.phase==='lobby'?<>
 <h2>Phòng {g.code}</h2>
 <Invite code={g.code} path={path} people={g.names.map((name,i)=>({name,tag:teams[side(g,i)]+' · '+maps[role(g,i)]}))} host={g.host} me={g.me} size={6} busy={busy} change={g.host===g.me?v=>send('configure',v):undefined}
 rules={[['Độ khó',g.mode,modes,'mode'],['Vai chủ phòng',g.map,scenes,'map'],['Số người',g.size,sizes,'size']]} note="Ghép đôi theo thứ tự vào phòng. Máy bù chỗ trống và ghép cặp với người lẻ."/>
 {g.host===g.me?<button className="primary" disabled={busy||g.names.length<2} onClick={()=>{unlock();send('start')}}>Bắt đầu trận</button>:<button onClick={unlock}>{audioReady?'Đã bật trống · Chờ chủ phòng':'Bật trống trước trận'}</button>}
 <ModeButton onClick={()=>send('leave')}>Rời phòng</ModeButton>
 </>:<Stage key={g.match+':'+g.seed} {...{g,offset,command,context,buffer,unlock,pause}} exit={async()=>{if(g.phase==='end'||await askUser('Rời trận đấu?'))g.code?send('leave'):menu()}} replay={()=>g.code?send('start'):solo()}/>}
 </main>
}
