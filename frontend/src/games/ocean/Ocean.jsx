import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import {read,save} from '../../storage'
import {askUser} from '../../ask'
import {finishGame} from '../../results'
import {holdSeat,joinAny,startCode} from '../../rooms'
import StartScreen,{Choices} from '../../StartScreen'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {post,errorText} from '../../site'
import {pace,turned} from '../../pace'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {maps,species,spread,create,control,advance,level,ranking} from './rules.mjs'
import {draw} from './scene'
import './ocean.css'

const files={flip,match,miss,win}
const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]}
export default function Ocean({player}){
 const [invite]=useState(()=>startCode('ocean'))
 const key='ocean:best:'+player.type+':'+player.name
 const [best,record]=useState(Number(read(key))||0),[far,extend]=useState(Number(read(key+':vo-tan'))||0)
 const [page,set]=useState(invite?'enter':'menu'),[mode,choose]=useState('solo'),[map,zone]=useState(0)
 const [skin,pick]=useState(()=>{const n=Number(read(key+':skin'));return species[n]?.[2]<=best?n:0})
 const [room,show]=useState(null),[code,type]=useState(invite),[error,warn]=useState(''),[busy,lock]=useState(false)
 const sound=useGameSounds('ocean:sound',files)
 const [followMouse,setFollowMouse]=useState(true)
 const state=useRef(),canvas=useRef(),input=useRef({x:0,y:0}),audio=useRef(sound),stick=useRef(),target=useRef(),followRef=useRef(true)
 followRef.current=followMouse
 audio.current=sound
 const [,refresh]=useState(0)
 const g=state.current,seat=room?.seat??0,p=g?.players[seat],online=!!room
 function reset(){
  state.current=null;target.current=null;show(null);set('menu');warn('');type('');holdSeat('ocean','')
  if(mode!=='online'&&species[skin][2]>best)pick(0)
  if(location.search)history.replaceState(null,'','/ca-lon-nuot-ca-be')
 }
 function dress(i){
  pick(i);save(key+':skin',String(i))
  if(page==='wait')request('join',i)
 }
 function start(){
  state.current=create(map,[{name:player.nick,skin}],false,mode==='endless');set('play')
 }
 function keep(game,score){
  if(game.endless){if(score>(Number(read(key+':vo-tan'))||0)){save(key+':vo-tan',String(score));extend(score)}}
  else if(score>(Number(read(key))||0)){save(key,String(score));record(score)}
 }
 function finish(game){
  const me=game.players[seat]
  keep(game,me.score)
  if(!online)finishGame('ocean',game.won||game.endless&&level(me)>=8?1:-1)
  audio.current.play(game.won||game.online&&me.score===ranking(game)[0]?.score?'win':'miss')
  set('end')
 }
 async function request(op,fish=skin,extra={}){
  if(busy)return
  lock(true);warn('')
  try{
   const data={code,map,skin:fish,...extra}
   const r=op==='quick'?await joinAny('ocean',data):await post('ocean/'+op,data)
   if(op==='leave'){reset();return}
   if(r.game?.players[r.seat].left){reset();warn('Bạn đã rời trận này.');return}
   holdSeat('ocean',r.code)
   show(r);type(r.code);zone(r.map);state.current=r.game;target.current=r.game
   history.replaceState(null,'','/ca-lon-nuot-ca-be?phong='+r.code)
   set(!r.game?'wait':r.game.end?'end':'play')
  }catch(e){if(page==='enter')reset();warn(errorText(e))}
  finally{lock(false)}
 }
 useEffect(()=>{if(page==='enter')request('join')},[])
 useEffect(()=>{
  if(!online||busy||!['wait','play'].includes(page))return
  let stopped=false,timer,failures=0,sent={x:0,y:0}
  async function sync(){
   const use=input.current.use
   input.current.use=false
   sent={x:input.current.x,y:input.current.y}
   try{
    const r=await post('ocean/sync',{code,x:input.current.x,y:input.current.y,use})
    if(stopped)return
    failures=0;warn(old=>old.startsWith('Đang kết nối')?'':old)
    if(r.game){
     if(r.game.players[r.seat].left){reset();return}
     target.current=r.game
     if(page==='wait'){show(r);state.current=r.game;set('play')}
     if(r.game.end){state.current=r.game;finish(r.game);return}
    }else show(r)
   }catch(e){
    if(stopped)return
    if([403,404].includes(e.status)){reset();warn(errorText(e));return}
    failures++;warn('Đang kết nối lại…')
   }
   if(!stopped)timer=failures||page==='wait'?pace(sync,1000):pace(sync,130,320,()=>input.current.use||turned(input.current,sent))
  }
  sync()
  return()=>{stopped=true;timer?.()}
 },[page,online,busy,code,seat])
 useEffect(()=>{
  if(page!=='play')return
  const keys=new Set()
  let frame,previous=performance.now(),hud=0,score=p.score,cause=p.cause,high=g.endless?far:best
  function loop(now){
   const dt=Math.max(0,Math.min(.08,(now-previous)/1000))
   previous=now
   const game=state.current
   if(!game||game.end)return
   const u=input.current
   if(!online){
    control(game,0,u.x,u.y,u.use);u.use=false
    advance(game,dt)
   }else{
    // Đoán tiếp chuyển động giữa hai lần nhận dữ liệu từ máy chủ.
    const snap=target.current
    control(snap,seat,u.x,u.y,false);advance(snap,dt)
    for(const list of ['players','sea'])snap[list].forEach((to,i)=>{
     const b=game[list][i]
     const k=Math.hypot(to.x-b.x,to.y-b.y)>120?1:1-Math.exp(-dt*16)
     const x=b.x+(to.x-b.x)*k,y=b.y+(to.y-b.y)*k
     Object.assign(b,to,{x,y})
    })
    game.time=snap.time
   }
   const me=game.players[seat]
   if(me.score>score){score=me.score;audio.current.play('match')}
   if(me.score>high){high=me.score;keep(game,high)}
   if(me.cause!==cause){cause=me.cause;audio.current.play('miss')}
   draw(canvas.current,game,seat,now/1000,stick.current)
   if(now-hud>90){hud=now;refresh(n=>n+1)}
   if(game.end)finish(game)
   else frame=requestAnimationFrame(loop)
  }
  const clear=()=>{keys.clear();stick.current=null;input.current={x:0,y:0};if(!online)set('pause')}
  const hide=()=>{if(document.hidden)clear()}
  const onModal=e=>{if(e.detail?.open)clear()}
  const change=e=>{
   if(document.querySelector('dialog[open]'))return
   if((e.code==='Escape'||e.code==='KeyP')&&!online&&e.type==='keydown'&&!e.repeat){e.preventDefault();set('pause');return}
   if(e.code==='KeyR'&&!online&&e.type==='keydown'&&!e.repeat){e.preventDefault();start();return}
   if(e.code==='Space'){e.preventDefault();if(e.type==='keydown'&&!e.repeat)input.current.use=true}
   if(!arrows[e.code])return
   e.preventDefault()
   if(e.type==='keydown')keys.add(e.code)
   else keys.delete(e.code)
   const u=input.current;u.x=u.y=0
   for(const k of keys){u.x+=arrows[k][0];u.y+=arrows[k][1]}
  }
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',hide);window.addEventListener('choivui:modal',onModal)
  window.addEventListener('keydown',change);window.addEventListener('keyup',change)
  frame=requestAnimationFrame(loop)
  return()=>{
   cancelAnimationFrame(frame);input.current={x:0,y:0};stick.current=null
   window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',hide);window.removeEventListener('choivui:modal',onModal)
   window.removeEventListener('keydown',change);window.removeEventListener('keyup',change)
  }
 },[page,online,seat])
 useEffect(()=>{
  if(page!=='pause')return
  const onKey=e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return
   if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();set('play')}
   else if(e.code==='KeyR'){e.preventDefault();start()}
  }
  window.addEventListener('keydown',onKey)
  return()=>window.removeEventListener('keydown',onKey)
 },[page])
 function move(e){
  const s=stick.current
  if(s){
   if(s.id!==e.pointerId)return
   const dx=e.clientX-s.startX,dy=e.clientY-s.startY,d=Math.max(34,Math.hypot(dx,dy))
   input.current.x=s.dx=dx/d;input.current.y=s.dy=dy/d
   return
  }
  if(!followRef.current||e.pointerType!=='mouse'||!state.current||!canvas.current)return
  const g0=state.current,me=g0.players[seat]
  if(!me)return
  const r=canvas.current.getBoundingClientRect(),w=r.width,h=r.height
  const scale=Math.max(w/g0.w,h/g0.h,Math.min(w/650,h/450))
  const camX=Math.max(0,Math.min(g0.w-w/scale,me.x-w/scale/2)),camY=Math.max(0,Math.min(g0.h-h/scale,me.y-h/scale/2))
  const wx=camX+(e.clientX-r.left)/scale,wy=camY+(e.clientY-r.top)/scale
  const dx=wx-me.x,dy=wy-me.y,d=Math.hypot(dx,dy)
  if(d<14){input.current.x=0;input.current.y=0}
  else{input.current.x=dx/d;input.current.y=dy/d}
 }
 const exit=<ModeButton disabled={busy} onClick={async()=>{if(page==='wait'||await askUser('Rời đấu trường?'))request('leave')}}>Rời phòng</ModeButton>
 // Phòng online mở sẵn mọi loài để không ai hơn nhau nhờ kỷ lục.
 const free=mode==='online'||page==='wait'
 const fishes=<div className="entry-choices oceanFish">
   <h2>Loài cá · {free?'Online mở mọi loài':'Kỷ lục '+best+' điểm'}</h2>
   <div role="group" aria-label="Loài cá" style={{'--columns':3}}>{species.map(([name,skill,need,color],i)=><button type="button" key={name} disabled={busy||!free&&best<need} aria-pressed={skin===i} onClick={()=>dress(i)}><i style={{background:color}}/>{name}<small>{!free&&best<need?'🔒 Cần '+need+' điểm':skill}</small></button>)}</div>
  </div>
 const status=error&&<span role="status">{error}</span>
 if(page==='enter')return <Entering/>
 if(page==='menu')return <StartScreen path="ca-lon-nuot-ca-be" start={()=>{sound.prepare();warn('');if(mode==='online')set('online');else start()}}>
   <Choices title="Chế độ" value={mode} onChange={v=>{choose(v);if(v!=='online'&&species[skin][2]>best)pick(0)}} columns={3} options={[['solo','Sinh tồn','Lên cấp 6'],['endless','Vô tận','Ăn cả cá mập'],['online','Đấu trường online','2–20 người']]}/>
   <Choices title={mode==='online'?'Vùng biển khi bạn mở phòng':'Vùng biển'} value={map} onChange={zone} columns={2} options={maps.map(([name,note],i)=>[i,name,note])}/>
   {fishes}
   {status}
 </StartScreen>
 return <main className={'oceanGame '+(page==='play'?'oceanLive':'')} onClickCapture={()=>sound.prepare()}>
  <div className="oceanBar">
   {page==='play'?<><b>★ {p.score}</b><span>Cấp {level(p)}</span><strong>{online?Math.ceil(120-g.time)+'s':'♥'.repeat(p.lives)}</strong></>:<h1>Cá lớn nuốt cá bé</h1>}
   <SoundButton sound={sound}/>
   {page==='play'&&online&&exit}
   {(page==='play'&&!online||page==='pause')&&<ModeButton onClick={async()=>{set('pause');if(await askUser('Bỏ ván đang chơi?'))reset()}}>⚙ Đổi chế độ</ModeButton>}
   {page==='play'&&!online&&<button aria-label="Tạm dừng" onClick={()=>set('pause')}>Ⅱ</button>}
  </div>
  {page==='online'&&<FindRoom code={code} type={type} busy={busy} request={request} back={reset}><b>{maps[map][0]} · {species[skin][0]}</b></FindRoom>}
  {page==='wait'&&<>
   <h2>Phòng chờ</h2>
   <Invite code={code} path="ca-lon-nuot-ca-be" people={room.users.map(u=>({name:u.name,tag:species[u.skin][0]}))} me={seat} size={20} busy={busy} change={seat===0?v=>request('configure',undefined,v):undefined}
    rules={[['Vùng biển',room.map,maps.map((v,i)=>[i,v[0]]),'map'],['Cỡ biển',(room.map===3?'Đại dương · ':'')+({1:'Vừa',1.4:'Rộng gấp 2',1.8:'Rộng gấp 3'})[spread(room.users.length)]+' · tự đổi theo số người'],['Thời gian','120 giây']]} note="Bị ăn sẽ mất một nửa tiến độ lớn rồi hồi sinh."/>
   {seat===0?<button className="primary" disabled={busy||room.users.length<2} onClick={()=>request('start')}>Bắt đầu</button>:'Chờ chủ phòng bắt đầu…'}
   {fishes}
   {exit}
  </>}
  {page==='play'&&<>
   <canvas ref={canvas} aria-label="Đại dương" onPointerDown={e=>{
    if(stick.current)return
    const r=e.currentTarget.getBoundingClientRect()
    e.currentTarget.setPointerCapture(e.pointerId)
    stick.current={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top,startX:e.clientX,startY:e.clientY,dx:0,dy:0}
   }} onPointerMove={move} onPointerLeave={e=>{if(!stick.current&&e.pointerType==='mouse'){input.current.x=input.current.y=0}}} onLostPointerCapture={e=>{if(stick.current?.id===e.pointerId){stick.current=null;input.current.x=input.current.y=0}}}/>
   <div className="oceanBar">
    <div><progress max="5" value={level(p)===(p.max||6)?5:p.food%5}/><small>{p.cause&&p.safe>0?'Vừa gặp '+p.cause:online?'Hạng '+(ranking(g).indexOf(p)+1)+'/'+ranking(g).length:level(p)===(p.max||6)?'Tối đa':5-p.food%5+' cá nữa lên cấp'}</small></div>
    <div style={{display:'flex',gap:6,alignItems:'center'}}><button aria-pressed={followMouse} onClick={()=>setFollowMouse(v=>!v)} title="Bật/tắt bơi theo con trỏ chuột">{followMouse?'🖱️ Theo chuột':'🕹️ Kéo thả'}</button><button className="primary" disabled={p.cool>0} onClick={()=>{input.current.use=true;sound.play('flip')}}>{species[p.skin][1]} {p.skill>0?'⚡':p.cool>0?Math.ceil(p.cool)+'s':''}</button></div>
   </div>
   <small>Kéo để bơi<span className="keys-only"> · Di chuột hoặc WASD/←↑↓→ · Space kỹ năng{online?'':' · P tạm dừng · R chơi lại'}</span></small>
  </>}
  {page==='pause'&&<><h2>Tạm dừng</h2><button className="primary" onClick={()=>set('play')}>Tiếp tục</button></>}
  {page==='end'&&<>
   <h2>{online?'Kết quả đấu trường':g.won?'Đạt cấp 6!':'Hết mạng'}</h2>
   <b>{p.score} điểm · Cấp {level(p)} · Kỷ lục {g.endless?far:best}</b>
   {online?<div className="oceanRoster">{ranking(g).map((v,i)=><span key={i}>{i+1}. {v.name} · {v.score} điểm</span>)}</div>:<button className="primary" onClick={start}>Chơi lại</button>}
   {online&&<button className="primary" disabled={busy} onClick={()=>request('again')}>Chơi lại cùng phòng</button>}
   <ModeButton onClick={reset}>⚙ Đổi chế độ</ModeButton>
  </>}
  {status}
 </main>
}
