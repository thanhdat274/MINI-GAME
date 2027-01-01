import React,{useEffect,useRef,useState} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import {FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import {read,save} from '../../storage'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import win from '../memory/audio/win.mp3'
import {maps,label,colors,start,tick,control,duration} from './rules.mjs'
import {mount} from './scene.mjs'
import './ink.css'

const path='dai-chien-son-mau-3d'
const tools=['🔫 Phun','💣 Lựu đạn','🖌️ Lăn','🔨 Búa sơn']
const blank=()=>({x:0,z:0,a:0,weapon:0,fire:false})
function sample(u){
 const action={...u,fire:u.fire||!!u.tap}
 u.tap=false
 return action
}
function Stick({aim,input}){
 function drag(e){
  const el=e.currentTarget
  if(e.type==='pointerdown')el.setPointerCapture(e.pointerId)
  if(!el.hasPointerCapture(e.pointerId))return
  const b=el.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2
  const length=Math.max(15,Math.hypot(x,z))
  el.firstChild.style.transform='translate('+x*19/length+'px,'+z*19/length+'px)'
  if(aim)Object.assign(input.current,{a:Math.atan2(z,x),fire:true,tap:true})
  else Object.assign(input.current,{x:x/length,z:z/length})
 }
 return <button className="ink-stick" aria-label={aim?'Ngắm và bắn':'Di chuyển'} onPointerDown={drag} onPointerMove={drag}
 onLostPointerCapture={e=>{
  e.currentTarget.firstChild.style.transform=''
  Object.assign(input.current,aim?{fire:false}:{x:0,z:0})
 }}><span>{aim?'Bắn':'Đi'}</span></button>
}
function Board({g,state,input}){
 const ref=useRef()
 useEffect(()=>mount(ref.current,g,state,input),[g.match])
 useEffect(()=>{
  const keys=new Set()
  function key(e){
   const k=e.code
   if(!/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Space|Digit[1234])$/.test(k)||e.ctrlKey||e.altKey)return
   e.preventDefault()
   if(e.type==='keydown')keys.add(k)
   else keys.delete(k)
   const down=(a,b)=>Number(keys.has(a)||keys.has(b))
   const u=input.current
   if(k.startsWith('Digit'))u.weapon=Number(k.at(-1))-1
   else if(k==='Space')u.fire=keys.has(k)
   else{
    u.x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
    u.z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
    if(!u.fire&&(u.x||u.z))u.a=Math.atan2(u.z,u.x)
   }
  }
  function reset(){keys.clear();Object.assign(input.current,{x:0,z:0,fire:false})}
  window.addEventListener('blur',reset)
  window.addEventListener('keydown',key)
  window.addEventListener('keyup',key)
  return ()=>{reset();window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',reset)}
 },[])
 function point(e){
  const el=e.currentTarget,b=el.getBoundingClientRect(),p=g.players[g.me]
  if(e.type==='pointerdown'){el.setPointerCapture(e.pointerId);input.current.fire=true;input.current.tap=true}
  const flat=el.width===1024
  input.current.a=Math.atan2(((e.clientY-b.top)/b.height-.5)*(flat?24:27.61)+12-p.z,((e.clientX-b.left)/b.width-.5)*(flat?32:35.2)+16-p.x)
 }
 return <canvas className="ink-board" aria-label="Sân đấu sơn" ref={ref} onPointerDown={point} onPointerMove={point} onLostPointerCapture={()=>input.current.fire=false}/>
}
export default function Ink({player}){
 const key='ink:'+player.type+':'+player.name
 const [rounds,earn]=useState(()=>Number(read(key))||0),[skin,dress]=useState(0)
 const [code,room]=useState(()=>startCode('ink')),[online,net]=useState(!!code),[page,go]=useState(code?'enter':'menu')
 const [size,format]=useState(2),[map,pick]=useState(0),[n,count]=useState(6)
 const [s,set]=useState(null),[busy,wait]=useState(false),[error,warn]=useState('')
 const sound=useGameSounds('ink:sound',{flip,win})
 const input=useRef(blank()),state=useRef(null),seq=useRef(0),pending=useRef(false)
 function update(g){
  const prev=state.current
  if(g?.players&&g.match!==prev?.match)input.current={...blank(),a:g.players[g.me].a,skin}
  if(g?.phase==='end'&&prev?.phase==='play'&&g.players[g.me].painted>0){
   save(key,String(rounds+1));earn(rounds+1)
   sound.play('win')
  }
  state.current=g;set(g)
 }
 function menu(){
  seq.current++;pending.current=false;wait(false);holdSeat('ink','');room('');update(null);go('menu');warn('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 function solo(){
  const g=start(size,map,size*2||n,Date.now(),(s?.match||0)+1)
  update({...g,me:0,names:g.players.map((_,i)=>i?'Máy '+i:'Bạn')})
 }
 async function send(op){
  if(op==='sync'&&pending.current)return
  const id=++seq.current
  pending.current=true
  if(op!=='sync')wait(true)
  try{
   const data={mode:size,map,code:state.current?.code||code,match:state.current?.match,...sample(input.current)}
   const r=op==='quick'?await joinAny('ink',data):await post('ink/'+op,data)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!state.current){holdSeat('ink',r.code);room(r.code)}
   update(r);warn('')
  }catch(e){
   if(id!==seq.current)return
   if(!state.current||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(id===seq.current){pending.current=false;wait(false)}}
 }
 useEffect(()=>{if(page==='enter')send('join')},[page])
 useEffect(()=>{
  if(!s)return
  if(s.code){
   const timer=setInterval(()=>send('sync'),s.phase==='play'?100:1200)
   return ()=>clearInterval(timer)
  }
  if(s.phase!=='play')return
  const bots=s.players.map((_,i)=>i!==0)
  const timer=setInterval(()=>{
   const g={...state.current}
   control(g.players[0],sample(input.current),g.t)
   tick(g,Date.now(),bots)
   update(g)
  },100)
  return ()=>clearInterval(timer)
 },[s?.phase,s?.code,s?.match])
 async function leave(){
  if(s.phase!=='end'&&!await askUser(s.code?'Rời phòng đấu?':'Bỏ trận đang chơi?'))return
  if(s.code)send('leave')
  else menu()
 }
 if(!s&&page==='menu')return <StartScreen path={path} start={()=>{sound.prepare();online?go('online'):solo()}}>
 <Choices title="Chế độ" value={online} onChange={net} options={[[false,'Đấu máy'],[true,'Online']]}/>
 <Choices title="Thể thức" value={size} onChange={format} options={[2,3,4,0].map(x=>[x,label(x)])}/>
 {!size&&!online&&<Choices title="Số người tính cả máy" value={n} onChange={count} options={[2,4,6,8,12].map(x=>[x,String(x)])}/>}
 <Choices title={online?'Sân khi tạo phòng':'Sân đấu'} value={map} onChange={pick} columns={2} options={maps.map((x,i)=>[i,x])}/>
 <Choices title={'Trang phục · '+rounds+' trận'} value={skin} onChange={i=>{if(rounds>=i)dress(i)}} options={[[0,'Phi công'],[1,rounds?'Tai mèo':'🔒 1 trận'],[2,rounds>=2?'Hào quang':'🔒 2 trận']]}/>
 </StartScreen>
 if(!s)return <main className="ink-game"><h1>Đại chiến sơn màu 3D</h1><FindRoom code={code} type={room} busy={busy} request={send} back={menu}>{error}</FindRoom></main>
 const {me,host,names,phase}=s
 const left=Math.ceil((duration-s.t)/10),p=s.players?.[me]
 const title=i=>s.size?(i?'Cam':'Xanh'):names[i]
 const ranking=s.scores?.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v)
 return <main className="ink-game">
 <ModeButton onClick={leave}>⚙ Đổi chế độ</ModeButton>
 <div className="ink-row"><b>{s.code?'Phòng '+s.code:maps[s.map]} · {label(s.size)}</b>
 {p&&<strong className="ink-time">{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</strong>}
 <SoundButton sound={sound}/></div>
 {error&&<p role="alert">{error}</p>}
 {phase==='lobby'?<>
 <Invite code={s.code} path={path} people={names.map((name,i)=>({name,tag:s.size?title(i%2):'Màu '+(i+1)}))} host={host} me={me} size={s.size*2||12} busy={busy}
 rules={[['Sân đấu',maps[s.map]],['Thể thức',label(s.size)]]} note={s.size?'Máy sẽ lấp ghế trống khi bắt đầu.':'Mỗi người một màu.'}/>
 {host===me?<button className="primary" disabled={busy||names.length<2} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu…</p>}
 </>:<>
 <div className="ink-row ink-scores">{ranking.filter(({i},j)=>phase==='end'||j<2||i===p.side).map(({v,i})=><span key={i}><i style={{background:colors[i]}}/>{title(i)}{i===p.side&&' ★'} {Math.round(v/s.total*1000)/10}%</span>)}</div>
 {phase==='end'?<section className="ink-end"><h2>{s.winner<0?'Hòa trận':title(s.winner)+' thắng!'}</h2>
 <p>Bạn đã sơn {p.painted} lượt ô · {rounds} trận tích lũy</p>
 {p.painted>0&&rounds===1?<p>Đã mở khóa mũ tai mèo!</p>:rounds===2&&p.painted>0?<p>Đã mở khóa hiệu ứng hào quang!</p>:null}
 {(!s.code||me===host)?<button className="primary" onClick={()=>s.code?send('start'):solo()}>Chơi lại</button>:<p>Chờ chủ phòng chơi lại</p>}</section>:<>
 <Board g={s} state={state} input={input}/>
 <div className="ink-row ink-controls"><Stick input={input}/>
 <div className="ink-tools">{tools.map((t,i)=><button key={t} aria-pressed={p.weapon===i} onClick={()=>{input.current.weapon=i;sound.play('flip')}}>{i===1&&p.weapon===1&&p.wait>0?(p.wait/10).toFixed(1)+'s':t}</button>)}</div>
 <Stick aim input={input}/></div>
 <small>WASD để đi · Giữ chuột để bắn · 1–4 đổi dụng cụ</small>
 </>}
 </>}
 </main>
}
