import React,{useRef,useState,useEffect} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import Art from './Art'
import {levels,maps,points,radius,start,advance,input} from './rules.mjs'
import './spot.css'

const path='tim-diem-khac-biet',sizes=[2,4,6,8].map(n=>[n,n+' người'])
const modes=levels.map((v,i)=>[i,v]),scenes=maps.map((v,i)=>[i,v])
const colors=['#e42057','#1255f4','#049368','#9c36d9','#d46100','#0085a7','#713522','#23304a']
const sounds={match,miss,win}

function Stage({g,offset,pick,exit,replay,sound,pause}){
 const [,refresh]=useState(0)
 useEffect(()=>{
  if(g.paused||g.phase==='end')return
  const timer=setInterval(()=>refresh(n=>n+1),100)
  return ()=>clearInterval(timer)
 },[g.paused,g.phase])
 const now=g.paused||Date.now()+offset.current
 const me=g.players[g.me],end=g.phase==='end',ready=g.begin>now
 const count=Object.keys(g.found).length
 const locked=me.lock>now
 const order=g.players.map((p,i)=>({...p,i})).sort((a,b)=>b.score-a.score)
 function choose(e){
  if(end||ready||g.reveal||locked||g.paused||now>=g.deadline)return
  const r=e.currentTarget.getBoundingClientRect()
  pick({x:480*(e.clientX-r.left)/r.width,y:320*(e.clientY-r.top)/r.height,round:g.round})
 }
 const lead=order.filter(p=>p.score===order[0].score)
 return <div className="sp-play">
 <div className="sp-bar"><b>Vòng {g.round+1}/3</b><b>🔍 {count}/{g.targets.length}</b>
 <b>⏱ {Math.max(0,Math.ceil((g.deadline-Math.max(now,g.begin))/1000))}s</b>
 {!g.code&&!end&&<button onClick={pause} aria-label={g.paused?'Tiếp tục':'Tạm dừng'}>{g.paused?'▶':'Ⅱ'}</button>}
 <SoundButton sound={sound}/></div>
 <div className="sp-pair">
 {[0,1].map(n=><svg key={n} viewBox="0 0 480 320" aria-label={'Tranh '+(n+1)} onClick={choose}>
 <Art scene={g.scene} targets={n?g.pictureB:g.pictureA}/>
 {g.targets.map(id=>{
  const owner=g.found[id],missing=owner===undefined
  if(missing&&!g.reveal)return null
  const [x,y]=points[id]
  return <g key={id} transform={'translate('+x+' '+y+')'} strokeDasharray={missing?'6 4':undefined}>
  <circle r={radius} fill="none" stroke="white" strokeWidth="7"/>
  <circle r={radius} fill="none" stroke={colors[owner]||'#202042'} strokeWidth="4"/>
  {!missing&&<><circle cx="19" cy="-19" r="11" fill={colors[owner]}/><text x="19" y="-14" fontSize="14" fontWeight="900" textAnchor="middle" fill="white">{owner+1}</text></>}
  </g>
 })}
 {locked&&me.miss&&<path transform={'translate('+me.miss.x+' '+me.miss.y+')'} d="M-10-10 10 10M10-10-10 10" stroke="#c60032" strokeWidth="6" strokeLinecap="round"/>}
 </svg>)}
 {(ready||g.paused)&&<div className="sp-cover">{g.paused?<button className="primary" onClick={pause}>▶ Tiếp tục</button>:maps[g.scene]+' · '+Math.ceil((g.begin-now)/1000)}</div>}
 </div>
 <div className="sp-tip" role="status">{end?(lead.length>1?'Đồng hạng nhất':g.winner===g.me?'🏆 Bạn thắng!':'🏆 '+g.names[g.winner]+' thắng!'):g.reveal?(count===g.targets.length?'Đã tìm đủ!':'Vòng nét đứt là điểm còn sót'):locked?'Chưa đúng · Chờ '+Math.ceil((me.lock-now)/1000)+'s':maps[g.scene]+' · Chạm vào điểm khác trên một trong hai tranh'}</div>
 <div className="sp-scores">{order.map(p=><div key={p.i} style={{'--player':colors[p.i]}}><b>{p.i+1}</b><span>{p.i===g.me?'★ ':''}{g.names[p.i]}</span><strong>{p.score}đ</strong></div>)}</div>
 {end&&(g.host===g.me?<button className="primary" onClick={replay}>Chơi lại</button>:<small>Chờ chủ phòng mở trận mới</small>)}
 <ModeButton onClick={exit}>{g.code?'Rời phòng':'Đổi chế độ'}</ModeButton>
 </div>
}

export default function Spot(){
 const [code,room]=useState(()=>startCode('spot')),[online,choose]=useState(false),[page,go]=useState(code?'enter':'menu')
 const [mode,difficulty]=useState(1),[size,count]=useState(2),[g,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const offset=useRef(0),serial=useRef(0),request=useRef(),live=useRef(null)
 const [map,select]=useState(0)
 const sound=useGameSounds('spot:sound',sounds)
 function update(next){
  const old=live.current
  if(old?.phase==='play'&&next?.phase==='end'&&next.winner===next.me)sound.play('win')
  else if(next?.players&&old?.players){
   if(next.players[next.me].score>old.players[old.me].score)sound.play('match')
   else if(next.players[next.me].lock>old.players[old.me].lock&&!old.paused)sound.play('miss')
  }
  live.current=next;set(next)
 }
 function pause(){
  const next=structuredClone(live.current)
  if(next.paused){
   const delta=Date.now()-next.paused
   for(const key of ['begin','deadline','nextBot','reveal'])if(next[key])next[key]+=delta
   for(const p of next.players)if(p.lock)p.lock+=delta
   next.paused=false
  }else next.paused=Date.now()
  update(next)
 }
 function pick(point){
  if(g.code)return send('sync',{pick:point})
  const next=structuredClone(live.current)
  const now=Date.now()
  const changed=advance(next,now)
  if(input(next,0,point,now)||changed)update(next)
 }
 function menu(){
  serial.current++;update(null);room('');go('menu');holdSeat('spot','');warn('');wait(false)
  history.replaceState(null,'','/'+path)
 }
 function solo(){
  offset.current=0
  const ids=Array.from({length:size},(_,i)=>i)
  update({...start(size,mode,map,ids.slice(1),Date.now()),seed:Date.now(),names:ids.map(i=>i?'Máy '+i:'Bạn'),me:0,host:0})
 }
 async function send(op,patch={}){
  if(busy)return
  if(op!=='sync'||patch.pick)wait(true)
  const stamp=Date.now(),id=++serial.current
  try{
   const data={code,mode:g?.mode??mode,size:g?.size??size,map:g?.map??map,match:g?.match,...patch}
   const r=op==='quick'?await joinAny('spot',data):await post('spot/'+op,data)
   if(id!==serial.current)return
   if(r.left===true)return menu()
   if(!g){room(r.code);holdSeat('spot',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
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
 <Choices title="Cách chơi" options={[[false,'Đấu máy'],[true,'Online · 2–8']]} value={online} onChange={choose}/>
 <Choices title="Độ khó" options={modes} value={mode} onChange={difficulty}/>
 <Choices title="Tranh đầu tiên" options={scenes} value={map} onChange={select}/>
 <Choices title="Số người · Máy bù chỗ" options={sizes} value={size} onChange={count}/>
 </StartScreen>
 return <main className="sp-game">
 {error&&<p role="alert">{error}</p>}
 {!g?<FindRoom code={code} type={room} busy={busy} request={send} back={menu}/>:g.phase==='lobby'?<>
 <h2>Phòng {g.code}</h2>
 <Invite code={g.code} path={path} people={g.names.map(name=>({name}))} host={g.host} me={g.me} size={8} busy={busy} change={g.host===g.me?v=>send('configure',v):undefined}
 rules={[['Độ khó',g.mode,modes,'mode'],['Tranh đầu tiên',g.map,scenes,'map'],['Số người',g.size,sizes,'size']]} note="Máy sẽ bù chỗ trống."/>
 {g.host===g.me?<button className="primary" disabled={busy||g.names.length<2} onClick={()=>{send('start')}}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
 <ModeButton onClick={()=>send('leave')}>Rời phòng</ModeButton>
 </>:<Stage key={g.match+':'+g.seed} {...{g,offset,pick,sound,pause}} exit={async()=>{if(g.phase==='end'||await askUser('Rời trận đấu?'))g.code?send('leave'):menu()}} replay={()=>g.code?send('start'):solo()}/>}
 </main>
}
