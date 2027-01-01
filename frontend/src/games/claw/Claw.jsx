import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {read,save} from '../../storage'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {modes,goals,themes,levels,toys,tiers,faces,clamp,sway,start,act,advance} from './rules.mjs'
import {emptyAlbum,collect,owned} from './album.mjs'
import {mount} from './scene.mjs'
import Plush from './Plush'
import './claw.css'

const path='gap-thu-bong-3d',files={flip,match,miss,win}
const FREE=1,FAST=2,BOT=4,SHARED=5,ONLINE=6
const scored=[0,FAST,3]
const arrows=[['←',-1,0,'Sang trái'],['↑',0,-1,'Ra sau'],['↓',0,1,'Ra trước'],['→',1,0,'Sang phải']]
const keys={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]}
const list=a=>a.map((v,i)=>[i,v])
const num=n=>n.toLocaleString('vi-VN')
function stored(key,fallback){try{return JSON.parse(read(key))||fallback}catch{return fallback}}

function Album({album,close}){
 const box=useRef()
 useEffect(()=>{box.current.showModal()},[])
 return <dialog ref={box} className="clawAlbum" aria-label="Bộ sưu tập" onClose={close} onClick={e=>{if(e.target===box.current)box.current.close()}}>
  <header><h2>Bộ sưu tập · {owned(album)}/{toys.length}</h2><button type="button" onClick={()=>box.current.close()}>Đóng</button></header>
  {tiers.map((tier,t)=><section key={tier}><h3>{tier}</h3><div className="clawToys">{toys.map((toy,id)=>toy.tier===t&&
   <div key={id} className={'clawToy'+(album.toys[id]?'':' missing')}>
    <Plush toy={toy}/><b>{album.toys[id]?toy.name:'Chưa có'}</b><small>{album.toys[id]?'×'+album.toys[id]:num(toy.points)+' điểm'}</small>
   </div>)}</div></section>)}
 </dialog>
}

function Stage({live}){
 const canvas=useRef(),[fail,setFail]=useState(false)
 useEffect(()=>{
  try{return mount(canvas.current,live)}catch{setFail(true)}
 },[])
 return fail?<p role="alert">Cần trình duyệt hỗ trợ WebGL 2 để mở máy gắp 3D.</p>
  :<canvas ref={canvas} aria-label="Máy gắp thú 3D. Kéo trên sàn máy để ngắm."/>
}

export default function Claw({player}){
 const sound=useGameSounds('claw:sound',files)
 const [code,room]=useState(()=>startCode('claw'))
 const [page,go]=useState(code?'enter':'menu')
 const [config,setup]=useState({mode:0,level:1,theme:0,rounds:3,count:2})
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const [over,look]=useState(false),[now,time]=useState(Date.now),[open,show]=useState(false),[paused,setPaused]=useState(false)
 const id=player.type+':'+player.name
 const [album,keepAlbum]=useState(()=>stored('claw:album:'+id,emptyAlbum()))
 const [best,keepBest]=useState(()=>stored('claw:best:'+id,{}))
 const game=useRef(null),offset=useRef(0),request=useRef(),seq=useRef(0),pending=useRef(false),pauseAt=useRef(0)
 const pos=useRef({x:0,z:0}),held=useRef(new Set()),live=useRef({}),albumRef=useRef(album),moved=useRef(false),heard=useRef('')
 const clock=()=>Date.now()+offset.current
 const mine=(r=game.current)=>!paused&&!!r?.game&&r.game.phase==='aim'&&(r.code?r.game.turn===r.me:r.game.mode===SHARED||r.game.turn===0)
 function togglePause(){
  const r=game.current
  if(!r||r.code||r.game?.phase==='end')return
  setPaused(p=>{
   if(!p){pauseAt.current=Date.now();held.current.clear();return true}
   const dt=Date.now()-pauseAt.current
   const gg=r.game
   if(gg){
    if(gg.deadline)gg.deadline+=dt
    if(gg.until)gg.until+=dt
    if(gg.at)gg.at+=dt
   }
   time(clock())
   return false
  })
 }
 // Vị trí thật của móc: chỗ người chơi ngắm cộng độ lắc.
 function tip(){
  const g=live.current.g
  if(!mine()){
   pos.current.x+=(g.x-pos.current.x)*.12;pos.current.z+=(g.z-pos.current.z)*.12
  }
  const w=sway(g.level,clock())
  return {x:clamp(pos.current.x+w.x,-4.8,4.8),z:clamp(pos.current.z+w.z,-2.9,2.9)}
 }
 function aimAt(x,z){
  if(!mine())return
  pos.current={x:clamp(x,-4.8,4.8),z:clamp(z,-2.9,2.9)};moved.current=true
 }
 function update(r){
  const g=r.game
  game.current=r
  if(g){
   live.current={...live.current,g,clock,aim:aimAt,get pos(){return tip()}}
   // Thú gắp được vào bộ sưu tập. Đọc lại phòng nhiều lần cũng chỉ tính một lần.
   const got=r.code?g.players[r.me]?.caught:g.mode===SHARED?g.players.flatMap(p=>p.caught):g.players[0].caught
   const next=collect(albumRef.current,(r.code||r.id)+':'+g.match,got||[])
   if(next!==albumRef.current){albumRef.current=next;keepAlbum(next);save('claw:album:'+id,JSON.stringify(next))}
   const mark=g.match+':'+g.seq+':'+g.phase
   const before=heard.current
   if(mark!==before){
    if(g.phase==='aim'){pos.current={x:0,z:0};moved.current=false}
    if(before&&g.phase==='drop'&&!g.drop.timeout)sound.play('flip')
    if(before&&g.phase!=='drop'&&g.last&&before!==g.match+':'+g.seq+':aim')sound.play(g.last.win?'match':'miss')
    if(before&&g.phase==='end'){
     if(g.winners.some(i=>r.code?i===r.me:g.mode===SHARED||i===0))sound.play('win',.5)
     if(!r.code&&scored.includes(g.mode)){
      const key=g.mode+'-'+g.level,score=g.players[0].score
      keepBest(b=>{
       if(score<=(b[key]||0))return b
       const n={...b,[key]:score};save('claw:best:'+id,JSON.stringify(n));return n
      })
     }
    }
    heard.current=mark
   }
  }
  set({...r})
 }
 function menu(){
  setPaused(false)
  seq.current++;game.current=null;pending.current=false;held.current.clear();set(null);wait(false);warn('');go('menu')
  holdSeat('claw','');room('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 function local(){
  setPaused(false)
  const {mode,level,theme,rounds,count}=config,n=mode===BOT?2:mode===SHARED?count:1
  offset.current=0;heard.current='';sound.prepare()
  const names=mode===BOT?['Bạn','Máy']:mode===SHARED?Array.from({length:n},(_,i)=>'Người '+(i+1)):['Bạn']
  update({id:'may-'+Date.now(),names,me:0,host:0,game:start(n,mode,Date.now(),1,rounds,theme,level)})
 }
 async function send(op,patch={}){
  // Nhịp cập nhật nhường chỗ cho nước đi của người chơi.
  if(pending.current)return
  const quiet=['sync','aim'].includes(op),r0=game.current,turn=++seq.current
  if(!quiet){pending.current=true;wait(true)}
  try{
   const data={code:r0?.code||code,theme:config.theme,rounds:config.rounds,...patch}
   const r=op==='quick'?await joinAny('claw',data):await post('claw/'+(op==='aim'?'move':op),data)
   if(turn!==seq.current)return
   if(r.left)return menu()
   if(!r0){room(r.code);holdSeat('claw',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   offset.current=r.now-Date.now();update(r);warn('')
  }catch(e){
   if(turn!==seq.current)return
   if(!r0||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(turn===seq.current&&!quiet){pending.current=false;wait(false)}}
 }
 request.current=send
 function drop(){
  if(!mine()||pending.current)return
  const r=game.current,g=r.game,move={op:'drop',match:g.match,seq:g.seq,...tip()}
  if(r.code)send('move',move)
  else if(act(g,g.turn,move,clock()))update(r)
 }
 live.current.over=over
 const latest=useRef();latest.current={drop,aimAt,togglePause}
 const g=s?.game,playing=!!g&&g.phase!=='end'
 useEffect(()=>{if(page==='enter'&&!game.current)send('join')},[page])
 useEffect(()=>{
  if(!playing)return
  const typing=e=>e.target.closest('input,dialog,textarea')
  function press(e){
   if(e.type==='keydown'&&!e.repeat&&!typing(e)&&!e.ctrlKey&&!e.metaKey){
    if(e.code==='KeyC'){e.preventDefault();look(v=>!v);return}
    if((e.code==='KeyP'||e.code==='Escape')&&!game.current?.code){e.preventDefault();latest.current.togglePause();return}
   }
   if(e.code==='Space'&&!typing(e)){e.preventDefault();if(e.type==='keydown'&&!e.repeat)latest.current.drop();return}
   if(!keys[e.code])return
   if(e.type==='keyup')held.current.delete(e.code)
   else if(!typing(e)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();held.current.add(e.code)}
  }
  const reset=()=>held.current.clear()
  let frame,last=performance.now()
  function step(t){
   frame=requestAnimationFrame(step)
   const dt=Math.min(.05,(t-last)/1000);last=t
   let x=0,z=0
   for(const k of held.current){const d=keys[k]||k.split(',').map(Number);x+=d[0];z+=d[1]}
   if(x||z)latest.current.aimAt(pos.current.x+Math.sign(x)*dt*3.4,pos.current.z+Math.sign(z)*dt*3.4)
  }
  frame=requestAnimationFrame(step)
  addEventListener('keydown',press);addEventListener('keyup',press);addEventListener('blur',reset)
  return ()=>{
   cancelAnimationFrame(frame);reset()
   removeEventListener('keydown',press);removeEventListener('keyup',press);removeEventListener('blur',reset)
  }
 },[playing])
 useEffect(()=>{
  if(!playing||paused)return
  const onModal=e=>{if(e.detail?.open&&!game.current?.code){pauseAt.current=Date.now();held.current.clear();setPaused(true)}}
  window.addEventListener('choivui:modal',onModal)
  const timer=setInterval(()=>{
   const r=game.current
   if(!r)return
   if(!r.code&&advance(r.game,Date.now()))update(r)
   time(clock())
  },100)
  return ()=>{clearInterval(timer);window.removeEventListener('choivui:modal',onModal)}
 },[playing,paused])
 useEffect(()=>{
  if(!s?.code)return
  let stop=false,t
  async function poll(){
   const r=game.current
   if(mine(r)&&moved.current){
    moved.current=false
    const {x,z}=pos.current
    await request.current('aim',{op:'aim',match:r.game.match,seq:r.game.seq,x,z})
   }else await request.current('sync')
   if(!stop)t=setTimeout(poll,playing?800:1500)
  }
  t=setTimeout(poll,500)
  return ()=>{stop=true;clearTimeout(t)}
 },[s?.code,playing])

 const albumButton=<button type="button" className="clawAlbumButton" onClick={()=>show(true)}>🧸 Bộ sưu tập · {owned(album)}/{toys.length}</button>
 const albumBox=open&&<Album album={album} close={()=>show(false)}/>
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="clawGame"><h2>Gắp thú bông 3D</h2>
  <FindRoom code={code} type={room} busy={busy} request={send} back={menu}>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 if(!s){
  const {mode,level,theme,rounds,count}=config,patch=v=>setup({...config,...v}),high=best[mode+'-'+level]
  return <><StartScreen path={path} start={()=>mode===ONLINE?go('online'):local()}>
   <Choices title="Chế độ" columns={2} options={list(modes)} value={mode} onChange={mode=>patch({mode})}/>
   <p>{goals[mode]}</p>
   {mode===SHARED&&<Choices title="Số người" columns={4} options={[2,3,4,5,6,7,8].map(n=>[n,String(n)])} value={count} onChange={count=>patch({count})}/>}
   {mode>=BOT&&<Choices title="Số lượt mỗi người" options={[3,5,8].map(n=>[n,n+' lượt'])} value={rounds} onChange={rounds=>patch({rounds})}/>}
   {mode!==ONLINE&&<Choices title="Độ khó" options={levels.map((v,i)=>[i,v,['Móc gần như đứng yên','Móc lắc vừa','Móc lắc mạnh'][i]])} value={level} onChange={level=>patch({level})}/>}
   <Choices title="Máy gắp" options={list(themes)} value={theme} onChange={theme=>patch({theme})}/>
   {scored.includes(mode)&&high>0&&<b>🏅 Kỷ lục · {num(high)} điểm</b>}
   {albumButton}
  </StartScreen>{albumBox}</>
 }
 const {names,me,host}=s,watching=s.code&&me<0
 async function leave(){
  if(!watching&&playing&&g.mode!==FREE&&!await askUser(s.code?'Rời phòng đang chơi?':'Bỏ ván đang chơi?'))return
  if(!s.code||watching)menu();else send('leave')
 }
 const exit=<ModeButton disabled={busy} onClick={leave}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 if(!g)return <main className="clawGame">
  {error&&<p role="alert">{error}</p>}
  <h2>Phòng {s.code}</h2>
  <Invite code={s.code} path={path} people={names} host={host} me={me} size={8} busy={busy} change={host===me?v=>send('configure',v):undefined}
   rules={[['Máy gắp',s.theme,themes.map((v,i)=>[i,v]),'theme'],['Số lượt gắp',s.rounds,[3,5,8].map(v=>[v,v+' lượt']),'rounds']]}/>
  {watching?names.length<8?<button className="primary" disabled={busy} onClick={()=>send('join')}>Vào phòng</button>:<p>Phòng đã đủ người.</p>
   :host===me?<button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>{names.length<2?'Chờ thêm người':'Bắt đầu gắp'}</button>:<p>Đợi chủ phòng bắt đầu.</p>}
  {exit}
 </main>
 const who=g.players[g.turn],self=g.players[g.mode===SHARED?g.turn:s.code?Math.max(0,me):0],can=mine(s)
 const until=g.mode===FAST?g.deadline:g.phase==='aim'?g.until:0
 const left=until?Math.max(0,Math.ceil((until-now)/1000)):null
 const multi=g.players.length>1,d=g.last,toy=d&&toys[d.id]
 const fresh=d&&(g.phase==='end'||g.phase==='aim'&&now-g.at<2400)
 const turnName=s.code&&g.turn===me||g.mode===BOT&&!g.turn?'Lượt của bạn':'Lượt của '+names[g.turn]
 const champs=g.phase==='end'?g.winners.map(i=>names[i]):[]
 const title=g.phase!=='end'?'':!multi?(champs.length?'🏆 Hoàn thành thử thách!':'Chưa đạt mục tiêu')
  :champs.length>1?'Hòa điểm: '+champs.join(', '):g.mode===BOT?(g.winners[0]===0?'🏆 Bạn thắng!':'Máy thắng'):'🏆 '+champs[0]+' thắng!'
 return <main className="clawGame">
  {error&&<p role="alert">{error}</p>}
  <div className="clawHud">
   <b>⭐ {num(self.score)}</b>
   {g.mode===3&&<b>💎 {self.rare}/3</b>}
   {g.rounds>0&&<b>Còn {Math.max(0,g.rounds-self.tries)} lượt</b>}
   {g.mode===FREE&&<b>🧸 {self.caught.length} thú</b>}
   {left!==null&&<b className={left<=5?'hurry':''}>⏱ {left}s</b>}
   {!s.code&&playing&&<button type="button" onClick={togglePause} aria-label={paused?'Tiếp tục':'Tạm dừng'}>{paused?'▶':'Ⅱ'}</button>}
   <SoundButton sound={sound}/>
  </div>
  <div className="clawStage">
   <Stage key={(s.code||s.id)+':'+g.theme} live={live}/>
   {playing&&multi&&<span className="clawTurn">{turnName}</span>}
   {paused&&playing&&<div className="clawEnd" role="status"><h2>Đang tạm dừng</h2><p>Nhấn P hoặc Esc để tiếp tục.</p><button type="button" className="primary" onClick={togglePause}>▶ Tiếp tục</button></div>}
   {fresh&&playing&&!paused&&<strong className={d.win?'good':''} role="status">{d.win?`${faces[toy.animal]} ${toy.name} · +${d.points}`:d.timeout?'Hết giờ ngắm!':d.slip?'Suýt được! Thú tuột khỏi móc':'Trượt rồi!'}</strong>}
   {!playing&&<div className="clawEnd" role="status"><h2>{title}</h2><p>{num(self.score)} điểm · {self.caught.length} thú{g.players.length===1&&self.rare?' · '+self.rare+' thú hiếm':''}</p>
    {!multi&&<div className="clawCaught">{self.caught.slice(-8).map((id,i)=><Plush key={i} toy={toys[id]}/>)}</div>}</div>}
  </div>
  {playing?<>
   <div className="clawPad">
    <div className="clawArrows">{arrows.map(([label,x,z,name])=><button key={name} type="button" aria-label={name} disabled={!can}
     onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);held.current.add(x+','+z)}} onLostPointerCapture={()=>held.current.delete(x+','+z)}
     onContextMenu={e=>e.preventDefault()}>{label}</button>)}</div>
    <button type="button" className="clawView" aria-pressed={over} onClick={()=>look(!over)}>{over?'Nhìn trước':'Nhìn từ trên'}</button>
    <button type="button" className="primary clawDrop" disabled={!can||busy} onClick={drop}>Gắp!</button>
   </div>
   <small>Kéo trên sàn máy để ngắm<span className="keys-only"> · WASD ngắm, Space gắp, C đổi góc nhìn{!s.code?', P tạm dừng':''}</span>{who.combo>1?' · 🔥 Chuỗi '+who.combo:''}</small>
  </>:watching?names.length<8&&<button className="primary" disabled={busy} onClick={()=>send('seat')}>Vào ván sau</button>
   :host===me?<button className="primary" disabled={busy} onClick={()=>s.code?send('start'):local()}>Chơi lại</button>:<p>Chờ chủ phòng mở ván mới.</p>}
  {multi&&<div className="clawTeams">{g.players.map((p,i)=><section key={i} className={playing&&i===g.turn?'now':''}>
   <b>{i===me&&s.code?'★ ':''}{names[i]}{p.out?' · đã rời':''}</b><span>{num(p.score)} điểm · {p.tries}/{g.rounds} lượt</span>
   <small>{p.caught.slice(-8).map(id=>faces[toys[id].animal]).join(' ')||'Chưa có thú'}</small></section>)}</div>}
  <div className="clawFoot">{albumButton}{exit}</div>
  {albumBox}
 </main>
}
