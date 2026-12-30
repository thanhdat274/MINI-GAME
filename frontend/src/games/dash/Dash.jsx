import React,{useEffect,useRef,useState} from 'react'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import StartScreen,{Choices} from '../../StartScreen'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {start,advance,input,rank,courses,length,skins} from './rules.mjs'
import {scene} from './scene.mjs'
import './dash.css'

const soundFiles={flip,match,miss,win}

const path='vuot-chuong-ngai-vat-3d'
const progress=()=>{
 try{return JSON.parse(localStorage.getItem('dash-stars'))||{stars:0,keys:[]}}
 catch{return {stars:0,keys:[]}}
}
function follow(g){
 const mine=g.runners.find(b=>b.i===g.me)
 if(g.phase==='end')return rank(g)[0]
 return mine&&!mine.done?mine:rank(g).find(b=>!b.done)||mine||g.runners[0]
}
function Stage({game,clock,control,action}){
 const canvas=useRef(),[failed,fail]=useState(false)
 useEffect(()=>{
  let arena,frame
  try{arena=scene(canvas.current)}catch{fail(true);return}
  let preview,source
  function render(){
   const g=game.current
   if(!g?.runners)return
   if(source!==g){source=g;preview=structuredClone(g)}
   input(preview,g.me,control.current.lane,control.current.jump)
   if(preview.phase==='race')advance(preview,Math.min(clock(),g.at+450))
   arena.paint(preview,follow(preview))
   frame=requestAnimationFrame(render)
  }
  render()
  return ()=>{cancelAnimationFrame(frame);arena.dispose()}
 },[])
 useEffect(()=>{
  const press=e=>{
   const k=e.code
   if(!['ArrowLeft','ArrowRight','ArrowUp','KeyA','KeyD','KeyW','Space'].includes(k))return
   if(e.target.closest('input,select,dialog'))return
   e.preventDefault()
   if(!e.repeat)action(['ArrowLeft','KeyA'].includes(k)?-1:['ArrowRight','KeyD'].includes(k)?1:0)
  }
  window.addEventListener('keydown',press)
  return ()=>window.removeEventListener('keydown',press)
 },[])
 return failed?<p role="alert">Không mở được WebGL 2. Hãy bật tăng tốc đồ họa để chơi.</p>:<canvas aria-label="Đường đua 3D" ref={canvas}/>
}
export default function Dash(){
 const sound=useGameSounds('dash:sound',soundFiles)
 const [code,room]=useState(()=>startCode('dash'))
 const [page,go]=useState(code?'enter':'menu'),[mode,choose]=useState('solo'),[n,count]=useState(12)
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const [stars,reward]=useState(()=>progress().stars),[skin,wear]=useState(0)
 const game=useRef(null),offset=useRef(0),seq=useRef(0),pending=useRef(false),control=useRef({}),request=useRef()
 const clock=()=>Date.now()+offset.current
 function menu(){
  seq.current++;game.current=null;set(null);go('menu');wait(false);pending.current=false
  holdSeat('dash','');room('');warn('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 function update(g){
  const key=[g.match,g.round,g.begin].join('-')
  const mine=g.runners?.find(b=>b.i===g.me)
  if(mine&&control.current.key!==key)control.current={key,lane:mine.lane,jump:mine.jump}
  if(['break','end'].includes(g.phase)&&g.order.includes(g.me)){
   const data=progress()
   if(!data.keys.includes(key)){
    data.stars+=g.phase==='end'?4:1
    data.keys=[key,...data.keys.slice(0,99)]
    try{localStorage.setItem('dash-stars',JSON.stringify(data))}catch{}
    reward(data.stars)
   }
  }
  game.current=g;set({...g})
 }
 function solo(){
  const ids=Array.from({length:n},(_,i)=>i)
  offset.current=0
  update({...start(n,Date.now(),ids.slice(1)),names:ids.map(i=>i?'Máy '+i:'Bạn'),skins:ids.map(i=>i?i%6:skin),me:0,host:0})
 }
 async function send(op){
  if(pending.current)return
  if(op!=='sync'){pending.current=true;wait(true)}
  const id=++seq.current,g=game.current
  try{
   const data={code,skin,match:g?.match,round:g?.round,lane:control.current.lane,jump:control.current.jump}
   const r=op==='quick'?await joinAny('dash',{skin}):await post('dash/'+op,data)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!g){room(r.code);holdSeat('dash',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   offset.current=r.now-Date.now();update(r);warn('')
  }catch(e){
   if(id!==seq.current)return
   if(!g||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(id===seq.current){pending.current=false;wait(false)}}
 }
 request.current=send
 function action(dir){
  const g=game.current,c=control.current
  if(!g||g.phase!=='race'||!g.runners.some(b=>b.i===g.me&&!b.done))return
  if(dir)c.lane=Math.max(-2,Math.min(2,c.lane+dir))
  else c.jump++
  if(g.code)request.current('sync')
  else input(g,g.me,c.lane,c.jump)
 }
 useEffect(()=>{if(page==='enter'&&!game.current)send('join')},[page])
 useEffect(()=>{
  if(!s||s.phase==='end'&&!s.code)return
  if(!s.code){
   const timer=setInterval(()=>{
    const g=game.current
    if(!g)return
    advance(g,clock());update({...g})
   },50)
   return ()=>clearInterval(timer)
  }
  let stop=false,t
  async function poll(){
   await request.current('sync')
   if(!stop)t=setTimeout(poll,s.phase==='race'?300:900)
  }
  t=setTimeout(poll,350)
  return ()=>{stop=true;clearTimeout(t)}
 },[s?.code,s?.phase,s?.host])
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="dashGame"><h1>Vượt chướng ngại vật 3D</h1>
 <FindRoom code={code} type={room} busy={busy} request={send} back={menu}><p>2–30 người · Máy bổ sung nếu chưa đủ 6 người</p>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 if(!s)return <StartScreen path={path} start={()=>mode==='solo'?solo():go('online')}>
 <Choices title="Chế độ" value={mode} onChange={choose} options={[['solo','Đấu máy'],['online','Online','2–30 người']]}/>
 {mode==='solo'&&<Choices title="Số vận động viên" value={n} onChange={count} options={[6,12,20,30].map(x=>[x,String(x)])}/>}
 <div className="dashCloset"><b>Trang phục · ⭐ {stars}</b>
 {skins.map(([label,color,cost],i)=><button key={i} style={{borderColor:color}} disabled={stars<cost} aria-pressed={skin===i} onClick={()=>wear(i)}>{skin===i?'✓ ':''}{label} {stars<cost?'🔒 '+cost+'⭐':''}</button>)}</div>
 </StartScreen>
 const {phase,me,names,host,round,order}=s
 const mine=s.runners?.find(b=>b.i===me)
 const qualified=order?.includes(me)
 const sorted=s.runners&&rank(s)
 const focus=s.runners&&follow(s)
 const remain=Math.ceil((s.begin-clock())/1000)
 return <main className="dashGame">
 {error&&<p role="alert">{error}</p>}
 {phase==='lobby'?<>
 <h2>Phòng {s.code} · {names.length}/30</h2><Invite code={s.code} path={path}/>
 <p>{names.join(' · ')}</p>
 {host===me?<button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>Bắt đầu đua</button>:<p>Đợi chủ phòng xuất phát…</p>}
 </>:<>
 <div className="dashHud"><b>{round===2?'Chung kết':'Vòng '+(round+1)} · {courses[round][0]}</b><span>🏁 {order.length}/{s.limit}</span><span>⏱ {Math.ceil(48-s.time)}s</span><SoundButton sound={sound}/></div>
 <div className="dashStage">
 <Stage {...{game,clock,control,action}}/>
 <div className="dashStatus">{focus.i===me?'Hạng '+(sorted.indexOf(mine)+1)+'/'+sorted.length:'Xem '+names[focus.i]} · {Math.max(0,Math.ceil(length(round)-focus.z))} m</div>
 {phase==='race'&&remain>0&&<strong>{remain}</strong>}
 {phase==='race'&&!!mine?.stun&&<strong>Về cờ!</strong>}
 {phase==='race'&&mine?.done&&<strong>Qua vòng!</strong>}
 {phase==='break'&&<strong>{qualified?'Qua vòng! +1 ⭐':'Đã bị loại'}<small>Vòng tiếp theo sắp bắt đầu</small></strong>}
 {phase==='end'&&<strong>🏆 {s.winner===me?'Bạn chiến thắng!':names[s.winner]+' thắng!'}<small>Trang phục · {stars} ⭐</small></strong>}
 </div>
 {phase==='end'?<>{host===me?<button className="primary" onClick={()=>s.code?send('start'):solo()}>Chơi lại</button>:<p>Chờ chủ phòng mở ván mới</p>}
 <p>{sorted.map((b,i)=>(i+1)+'. '+names[b.i]).join(' · ')}</p></>:mine?<>
 <div className="dashKeys">{[[-1,'←'],[1,'→'],[0,'Nhảy ↑']].map(([dir,label])=><button key={dir} onClick={()=>action(dir)}>{label}</button>)}</div>
 <small>Tự chạy · A/D hoặc ← → đổi làn · Space để nhảy</small></>:<p>Bạn đã bị loại · Đang xem cuộc đua</p>}
 </>}
 <div><button className="mode-switch" onClick={async()=>{if(['lobby','end'].includes(phase)||!mine||await askUser('Rời cuộc đua?'))s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'Đổi chế độ'}</button></div>
 </main>
}
