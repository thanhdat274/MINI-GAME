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
import {useAtmosphere} from './atmosphere.mjs'
import {school} from './scene.mjs'
import {levels,maps,start,advance,input,gate,lockers,x,z,distance,floors} from './rules.mjs'
import './haunt.css'

const path='truong-hoc-ma-am-3d',sizes=[2,3,4,5,6].map(n=>[n,n+' người'])
const modes=levels.map((v,i)=>[i,v]),scenes=maps.map((v,i)=>[i,v])
const sounds={match,miss,win}
const binding={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyE:'hide',KeyF:'light'}
function MapView({g}){
 const p=g.players[g.me]
 const dot=(id,c,r,key)=><circle key={key} cx={x(id)+.5} cy={z(id)+.5} r={r} fill={c}/>
 return <svg className="ha-map" viewBox="0 0 17 13" aria-label="Sơ đồ trường">
 {floors[g.map].map((tile,id)=>tile==='.'&&<rect key={id} x={x(id)} y={z(id)} width="1.03" height="1.03" fill="#3d5060"/>)}
 {lockers.map(id=>dot(id,'#c091ff',.38,id))}
 {g.seals.map(id=>dot(id,'#ffce3f',.41,id))}
 <rect x={x(gate)} y={z(gate)} width="1" height="1" fill="#46ff75"/>
 {g.players.map((q,i)=>i!==g.me&&dot(q.id,q.down?'#ff8c52':'#57ecee',.4,i))}
 {g.ghosts.map((m,i)=>distance(m.id,p.id)<=6&&dot(m.id,'#ff233c',.49,i))}
 <path transform={'translate('+(x(p.id)+.5)+' '+(z(p.id)+.5)+') rotate('+p.dir*90+')'} d="M0-.87.62.58 0 .33-.62.58Z" fill="#fff" stroke="#0c1426" strokeWidth=".1"/>
 </svg>
}
function Stage({g,offset,command,exit,replay,sound,pause}){
 const canvas=useRef(),data=useRef(),[failed,fail]=useState(false),[big,enlarge]=useState(false)
 const [,refresh]=useState(0)
 data.current={g,command,pause}
 useEffect(()=>{
  let view,frame,timer
  try{view=school(canvas.current,data.current.g)}catch(e){console.error(e);fail(true)}
  function render(t){
   if(view)view.paint(data.current.g,t)
   frame=requestAnimationFrame(render)
  }
  frame=requestAnimationFrame(render)
  const key=e=>{
   if(e.target.closest('input,textarea,dialog')||document.querySelector('dialog[open]'))return
   if(e.code==='KeyP'&&!e.repeat&&!data.current.g.code)data.current.pause()
   const k=binding[e.code]
   if(!k)return
   e.preventDefault()
   if(e.repeat)return
   data.current.command(k)
   clearInterval(timer)
   if(k==='up'||k==='down')timer=setInterval(()=>data.current.command(k),410)
  }
  const stop=()=>clearInterval(timer)
  const tick=setInterval(()=>{if(Date.now()+offset.current<=data.current.g.begin+300)refresh(n=>n+1)},150)
  window.addEventListener('keydown',key);window.addEventListener('keyup',stop);window.addEventListener('blur',stop)
  return ()=>{clearInterval(tick);stop();cancelAnimationFrame(frame);view?.dispose()
   window.removeEventListener('keydown',key);window.removeEventListener('keyup',stop);window.removeEventListener('blur',stop)}
 },[])
 const p=g.players[g.me],end=g.phase==='end',near=g.ghosts.some(m=>distance(m.id,p.id)<4)
 useAtmosphere(g,sound.enabled,near)
 const countdown=Math.ceil((g.begin-(g.paused||Date.now()+offset.current))/1000)
 const ready=countdown>0
 const status=p.down?'Bị bắt · Chờ đồng đội đến cứu':p.hidden?'Đang ẩn trong tủ · E để ra':g.ghosts.some(m=>m.target===g.me)?'Ma đang đuổi! Rẽ và tắt đèn':near?'Có ma ở gần!':lockers.includes(p.id)?'Nhấn E để trốn trong tủ':!g.seals.length?'Đến cổng xanh để thoát!':g.players.some(q=>q.down)?'Đến chấm cam để cứu bạn':'Thu bùa vàng · Tủ tím để trốn'
 return <div className="ha-play">
 <div className="ha-bar"><b>🧿 {g.total-g.seals.length}/{g.total}</b><b>⏱ {Math.ceil((g.limit-g.tick)/10)}s</b><b>🔋{Math.ceil(p.battery/10)}%</b>
 {!g.code&&!end&&<button onClick={pause} aria-label={g.paused?'Tiếp tục':'Tạm dừng'}>{g.paused?'▶':'Ⅱ'}</button>}<SoundButton sound={sound}/></div>
 <div className={'ha-view'+(near&&!p.hidden?' ha-danger':'')}>
 <canvas ref={canvas} aria-label="Hành lang trường học 3D"/>
 <button className={'ha-radar'+(big?' ha-big':'')} aria-label="Phóng to hoặc thu nhỏ bản đồ" onClick={()=>enlarge(!big)}><MapView g={g}/></button>
 <div className="ha-mates">{g.players.map((q,i)=><div key={i}>{q.down?'🆘':q.hidden?'◈':i+1} {i===g.me?'Bạn':g.names[i]} · {q.keys} 🧿 · {q.saves} ✚</div>)}</div>
 {p.hidden&&<div className="ha-slats"/>}
 <div className="ha-status">{status}</div>
 {failed&&<div className="ha-cover">Cần trình duyệt hỗ trợ WebGL 2.</div>}
 {!end&&!ready&&!p.down&&!g.paused&&<div className="ha-pad">
 <div>{[['left','↶','Quay trái'],['up','↑','Tiến'],['right','↷','Quay phải'],['down','↓','Lùi']].map(([k,label,title])=><button key={k} aria-label={title} disabled={p.hidden} onClick={()=>command(k)}>{label}</button>)}</div>
 <section><button disabled={p.hidden} onClick={()=>command('light')}>{p.light?'Tắt đèn':'Bật đèn'} · F</button>
 <button disabled={!lockers.includes(p.id)} onClick={()=>command('hide')}>{p.hidden?'Ra ngoài':'Ẩn nấp'} · E</button></section></div>}
 {!failed&&(ready||end||g.paused)&&<div className="ha-cover">
 <h2>{end?g.winner===0?'Cả đội đã thoát!':g.tick>=g.limit?'Đã hết giờ':'Cả đội bị bắt':g.paused?'Tạm dừng':maps[g.map]}</h2>
 {end?<><p>Đã thu {g.total-g.seals.length}/{g.total} bùa · Cứu {g.players.reduce((n,q)=>n+q.saves,0)} lượt</p>{g.host===g.me?<button className="primary" onClick={replay}>Chơi lại</button>:'Chờ chủ phòng'}</>:g.paused?<button className="primary" onClick={pause}>▶ Tiếp tục</button>:<b>Tìm {g.total} bùa rồi đến cổng xanh · {countdown}</b>}
 </div>}
 </div>
 <small>W/S tiến lùi · A/D quay · F đèn · E tủ · Đến gần để cứu bạn</small>
 <ModeButton onClick={exit}>{g.code?'Rời phòng':'Đổi chế độ'}</ModeButton>
 </div>
}

export default function Haunt(){
 const [code,room]=useState(()=>startCode('haunt')),[online,choose]=useState(false),[page,go]=useState(code?'enter':'menu')
 const [mode,difficulty]=useState(1),[size,count]=useState(2),[g,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const offset=useRef(0),serial=useRef(0),request=useRef(),live=useRef(null)
 const outgoing=useRef([]),sequence=useRef(0)
 const [map,select]=useState(0)
 const sound=useGameSounds('haunt:sound',sounds)
 const currentSound=useRef(sound);currentSound.current=sound
 function update(next){
  const old=live.current
  if(old?.match!==next?.match||old?.seed!==next?.seed){
   outgoing.current=[];sequence.current=next?.players?.[next.me]?.seq||0
  }
  if(old?.phase==='play'&&next?.phase==='end')currentSound.current.play(next.winner===0?'win':'miss')
  else if(next?.players&&old?.players){
   if(next.seals.length<old.seals.length||old.players[next.me].down&&!next.players[next.me].down)currentSound.current.play('match')
   if(!old.players[next.me].down&&next.players[next.me].down)currentSound.current.play('miss')
  }
  live.current=next;set(next)
 }
 function pause(){
  const next=structuredClone(live.current)
  if(!next||next.code||next.phase!=='play')return
  if(next.paused){
   const delta=Date.now()-next.paused
   next.begin+=delta;next.at+=delta;next.paused=false
  }else next.paused=Date.now()
  update(next)
 }
 function command(key){
  const current=live.current
  if(!current||current.paused||current.phase!=='play'||current.players[current.me].down||Date.now()+offset.current<current.begin||document.querySelector('dialog[open]'))return
  const cmd={seq:++sequence.current,key}
  if(current.code){
   if(outgoing.current.length<3)outgoing.current.push(cmd)
   request.current('sync')
  }else input(current,0,[cmd])
 }
 function menu(){
  serial.current++;update(null);room('');go('menu');holdSeat('haunt','');warn('');wait(false)
  history.replaceState(null,'','/'+path)
 }
 function solo(){
  offset.current=0
  const ids=Array.from({length:size},(_,i)=>i)
  update({...start(size,mode,map,ids.slice(1),Date.now()),seed:Date.now(),names:ids.map(i=>i?'Máy '+i:'Bạn'),me:0,host:0})
 }
 async function send(op,patch={}){
  if(busy)return
  if(op!=='sync')wait(true)
  const stamp=Date.now(),id=++serial.current
  try{
   const data={code,mode:g?.mode??mode,size:g?.size??size,map:g?.map??map,match:g?.match,commands:outgoing.current,...patch}
   const r=op==='quick'?await joinAny('haunt',data):await post('haunt/'+op,data)
   if(id!==serial.current)return
   if(r.left===true)return menu()
   if(!g){room(r.code);holdSeat('haunt',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   if(g?.begin!==r.begin||!g||r.phase==='lobby'){offset.current=r.now-(stamp+Date.now())/2}
   if(r.players){
    const player=r.players[r.me]
    outgoing.current=player.down?[]:outgoing.current.filter(c=>c.seq>player.seq)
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
   },70)
   return ()=>clearInterval(timer)
  }
  let stop=false,t
  async function poll(){await request.current('sync');if(!stop)t=setTimeout(poll,g.phase==='play'?140:750)}
  t=setTimeout(poll,100)
  return ()=>{stop=true;clearTimeout(t)}
 },[g?.code,g?.phase,g?.match])
 if(!g&&page==='enter')return <Entering/>
 if(!g&&page==='menu')return <StartScreen path={path} start={()=>{online?go('online'):solo()}}>
 <Choices title="Cách chơi" options={[[false,'Cùng bot'],[true,'Online · 2–6']]} value={online} onChange={choose}/>
 <Choices title="Độ khó" options={modes} value={mode} onChange={difficulty}/>
 <Choices title="Khu vực" options={scenes} value={map} onChange={select}/>
 <Choices title="Số người · Máy bù chỗ" options={sizes} value={size} onChange={count}/>
 </StartScreen>
 return <main className="ha-game">
 {error&&<p role="alert">{error}</p>}
 {!g?<FindRoom code={code} type={room} busy={busy} request={send} back={menu}/>:g.phase==='lobby'?<>
 <h2>Phòng {g.code}</h2>
 <Invite code={g.code} path={path} people={g.names.map(name=>({name}))} host={g.host} me={g.me} size={6} busy={busy} change={g.host===g.me?v=>send('configure',v):undefined}
 rules={[['Độ khó',g.mode,modes,'mode'],['Khu vực',g.map,scenes,'map'],['Số người',g.size,sizes,'size']]} note="Máy sẽ bù chỗ trống."/>
 {g.host===g.me?<button className="primary" disabled={busy||g.names.length<2} onClick={()=>{send('start')}}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
 <ModeButton onClick={()=>send('leave')}>Rời phòng</ModeButton>
 </>:<Stage key={g.match+':'+g.seed} {...{g,offset,command,sound,pause}} exit={async()=>{if(g.phase==='end'||await askUser('Rời trận đấu?'))g.code?send('leave'):menu()}} replay={()=>g.code?send('start'):solo()}/>}
 </main>
}
