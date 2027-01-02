import React,{useRef,useState,useEffect} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import useGameSounds from '../../useGameSounds'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import Stage from './Stage'
import {levels,maps,start,advance,input,snapshot} from './rules.mjs'
const path='than-giao-cach-cam',sizes=[2,3,4,5,6,8,10,12].map(n=>[n,n+' người'])
const modes=levels.map((v,i)=>[i,v]),roles=maps.map((v,i)=>[i,v])
const sounds={match,miss,win}

export default function Mind(){
 const [code,room]=useState(()=>startCode('mind')),[online,choose]=useState(false),[page,go]=useState(code?'enter':'menu')
 const [mode,difficulty]=useState(1),[size,count]=useState(2),[g,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const offset=useRef(0),serial=useRef(0),request=useRef(),live=useRef(null)
 const [map,select]=useState(0)
 const sound=useGameSounds('mind:sound',sounds)
 const audio=useRef(sound)
 audio.current=sound
 function update(next){
  const old=live.current
  if(old?.phase==='play'&&next?.phase==='end')audio.current.play(next.duoWin||(next.scores.length>2&&next.winner>=0&&next.scores[next.me]===Math.max(...next.scores))?'win':'match')
  else if(next?.reveal&&!old?.reveal)audio.current.play(next.gains[next.me]?'match':'miss')
  live.current=next;set(next)
 }
 function pause(){
  const next=structuredClone(live.current)
  if(next.paused){
   const delta=Date.now()-next.paused
   next.begin+=delta;next.deadline+=delta
   next.paused=0
  }else next.paused=Date.now()
  update(next)
 }
 function command(cmd){
  const current=live.current
  const action={...cmd,round:current.round}
  if(current.code)return send('sync',{action})
  const next=structuredClone(current)
  const now=Date.now()
  const changed=advance(next,now)
  if(input(next,0,action,now)||changed){update(next);return true}
  return false
 }
 function menu(){
  serial.current++;update(null);room('');go('menu');holdSeat('mind','');warn('');wait(false)
  history.replaceState(null,'','/'+path)
 }
 function solo(){
  offset.current=0
  const ids=Array.from({length:size},(_,i)=>i)
  update({...start(size,mode,map,ids.slice(1),Date.now()),seed:Date.now(),names:ids.map(i=>i?'Máy '+i:'Bạn'),me:0,host:0})
 }
 async function send(op,patch={}){
  if(busy)return
  if(op!=='sync'||patch.action)wait(true)
  const stamp=Date.now(),id=++serial.current
  try{
   const data={code,mode:g?.mode??mode,size:g?.size??size,map:g?.map??map,match:g?.match,...patch}
   const r=op==='quick'?await joinAny('mind',data):await post('mind/'+op,data)
   if(id!==serial.current)return
   if(r.left===true)return menu()
   if(!g){room(r.code);holdSeat('mind',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   if(g?.begin!==r.begin||!g||r.phase==='lobby'){offset.current=r.now-(stamp+Date.now())/2}
   update(r);warn('');return true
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
    if(current.bots.every(i=>current.ready[i])&&Date.now()<current.deadline)return
    const next=structuredClone(current)
    if(advance(next,Date.now()))update(next)
   },150)
   return ()=>clearInterval(timer)
  }
  let stop=false,t
  async function poll(){await request.current('sync');if(!stop)t=setTimeout(poll,g.phase==='play'?650:1200)}
  t=setTimeout(poll,100)
  return ()=>{stop=true;clearTimeout(t)}
 },[g?.code,g?.phase,g?.match])
 if(!g&&page==='enter')return <Entering/>
 if(!g&&page==='menu')return <StartScreen path={path} start={()=>{online?go('online'):solo()}}>
 <Choices title="Cách chơi" options={[[false,'Cùng bot'],[true,'Online · 2–12']]} value={online} onChange={choose}/>
 <Choices title="Số câu" options={modes} value={mode} onChange={difficulty}/>
 <Choices title="Chủ đề" options={roles} value={map} onChange={select}/>
 <p>Chọn bí mật trong 20 giây. Mỗi người trùng ý với bạn đem lại 1 điểm.</p>
 <Choices title="Số người · Máy bù chỗ" options={sizes} value={size} onChange={count}/>
 </StartScreen>
 return <main className="mc-game">
 {error&&<p role="alert">{error}</p>}
 {!g?<FindRoom code={code} type={room} busy={busy} request={send} back={menu}/>:g.phase==='lobby'?<>
 <h2>Phòng {g.code}</h2>
 <Invite code={g.code} path={path} people={g.names.map(name=>({name}))} host={g.host} me={g.me} size={12} busy={busy} change={g.host===g.me?v=>send('configure',v):undefined}
 rules={[['Số câu',g.mode,modes,'mode'],['Chủ đề',g.map,roles,'map'],['Số người',g.size,sizes,'size']]} note="Máy bù chỗ trống. Hai người cùng thắng nếu trùng ít nhất nửa số câu."/>
 {g.host===g.me?<button className="primary" disabled={busy||g.names.length<2} onClick={()=>{send('start')}}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
 <ModeButton onClick={()=>send('leave')}>Rời phòng</ModeButton>
 </>:<Stage g={g.code?g:{...snapshot(g,0),me:0,host:0,names:g.names,paused:g.paused}} key={g.match+':'+g.seed} {...{offset,command,sound,pause,busy}} exit={async()=>{if(g.phase==='end'||await askUser('Rời trận đấu?'))g.code?send('leave'):menu()}} replay={()=>g.code?send('start'):solo()}/>}
 </main>
}
