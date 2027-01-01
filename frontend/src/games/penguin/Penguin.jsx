import React,{useMemo,useRef,useState,useEffect} from 'react'
import ModeButton from '../../ModeButton'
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
import {Bird} from './Cover'
import {ARENAS,BREAK,BUMPER_R,bumpers,full,hole,sizeFor,start,bot,move,tick,live,simulate,duration,nextRadius} from './rules.mjs'
import './penguin.css'

const soundFiles={flip,match,miss,win}

const path='chim-canh-cut-day-nhau'
const color=i=>'hsl('+((i*137+4)%360)+' 84% 56%)'
const rad=a=>a*Math.PI/180
const deg=(x,y)=>(Math.round(Math.atan2(y,x)*180/Math.PI)+360)%360
// Mũi tên trên băng chỉ hướng băng trôi, dài bằng quãng cả đàn sẽ bị đẩy.
const phaseArrow=({x,y},done)=>!done&&<g className="pengDrift" transform={'rotate('+Math.atan2(y,x)*180/Math.PI+')'} fill="none" stroke="#0b7fb5" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity=".55">
 {[-70,0,70].map(v=><path key={v} d={'M'+(-Math.hypot(x,y)/2)+' '+v+'h'+Math.hypot(x,y)+'m-12 -11l12 11l-12 11'}/>)}</g>
function Ice({s,now,a,p,aim,can}){
 const sliding=s.phase==='slide'
 const film=useMemo(()=>sliding?simulate(s,true).film:null,[sliding,s.match,s.round,s.code])
 const frame=Math.max(0,Math.floor((now-s.until+duration)*.06))
 const {pieces,radius}=film?.[Math.min(frame,film.length-1)]||s
 const me=pieces[s.me],edge=full(s)+36,pit=hole(s)
 function point(e){
  if(!can)return
  const el=e.currentTarget
  if(e.type==='pointerdown')el.setPointerCapture(e.pointerId)
  if(!el.hasPointerCapture(e.pointerId))return
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(el.getScreenCTM().inverse())
  const x=pt.x-me.x,y=pt.y-me.y
  aim(deg(x,y),Math.min(100,Math.round(Math.hypot(x,y)/1.35)))
 }
 return <svg className="pengIce" viewBox={[-edge,-edge,2*edge,2*edge].join(' ')} onPointerDown={point} onPointerMove={point} style={{touchAction:can?'none':'auto'}} aria-label="Sân băng">
 <defs><radialGradient id="pengSnow"><stop stopColor="#fff"/><stop offset="1" stopColor="#a9ebff"/></radialGradient></defs>
 {Array.from({length:52},(_,i)=><path key={i} transform={'translate('+(i*137%490-245)*edge/246+' '+(i*59%490-245)*edge/246+')'} d="M-9 0Q-5 5 0 0Q4 5 9 0" stroke="#7de7ff70" strokeWidth="2" fill="none"/>)}
 <circle r={radius} cy="8" fill="#4cc0ed" stroke="#93eaff" strokeWidth="3"/>
 <circle r={radius} fill="url(#pengSnow)" stroke="white" strokeWidth="4"/>
 {Array.from({length:18},(_,i)=><path key={i} d="M0 0 8 20-1 27 5 42" transform={'rotate('+20*i+') translate(0 '+(-radius)+') scale('+radius/210+')'} fill="none" stroke="#fff9" strokeWidth="3"/>)}
 {s.phase==='aim'&&<circle r={nextRadius(s)} fill="none" stroke="#0e84bc" strokeWidth="2" strokeDasharray="7 6"/>}
 {s.arena==='donut'&&<><circle r={pit} fill="#0767a1" stroke="#93eaff" strokeWidth="3"/><circle r={pit-8} fill="none" stroke="#7de7ff55" strokeWidth="2" strokeDasharray="5 5"/></>}
 {s.holes?.map((h,k)=><g key={'h'+k} transform={'translate('+h.x+' '+h.y+')'}><circle r={h.r} fill="#0767a1" stroke="#93eaff" strokeWidth="3"/><circle r={h.r-7} fill="none" stroke="#7de7ff55" strokeWidth="2" strokeDasharray="5 5"/></g>)}
 {s.cracks?.map((h,k)=>{
  const broken=sliding&&frame+1>=BREAK
  return <g key={'c'+k} transform={'translate('+h.x+' '+h.y+')'}><circle r={h.r} fill={broken?'#0767a1':'#5fb9dd55'} stroke={broken?'#93eaff':'#c2410c'} strokeWidth="3" strokeDasharray={broken?undefined:'6 5'}/>
  {!broken&&[0,72,144,216,288].map(v=><path key={v} d={'M0 0L'+h.r*.35+' 4 '+h.r*.6+' -3 '+h.r*.95+' 2'} transform={'rotate('+(v+k*31)+')'} fill="none" stroke="#1d6f97" strokeWidth="2.5" strokeLinejoin="round"/>)}</g>
 })}
 {s.drift&&phaseArrow(s.drift,s.phase==='end')}
 {s.arena==='bumper'&&bumpers(s).map(([bx,by],k)=><g key={k} transform={'translate('+bx+' '+by+')'}><circle r={BUMPER_R} fill="#6be2ff" stroke="#fff" strokeWidth="3"/><circle r={BUMPER_R-6} fill="#ffda50"/></g>)}
 <path d="M-10 0H10M0-10V10" stroke="#64bfe4" strokeWidth="3"/>
 {pieces.map(b=>{
  const i=b.i,mine=i===s.me
  if(b.out&&(!b.fell||frame-b.fell>30))return null
  const t=(frame-b.fell)/30
  return <g key={i} transform={'translate('+b.x+' '+b.y+')'}>
   {b.out?<g opacity={1-t}><circle r={12+t*30} stroke="#fff" strokeWidth="4" fill="none"/>{[0,60,120,180,240,300].map(v=><circle key={v} transform={'rotate('+v+')'} cy={12+t*42} r="4" fill="white"/>)}</g>:<>
   {mine&&<circle r="22" stroke="#ffb20c" strokeWidth="4" fill="#ffe05988"/>}
   <g transform={'rotate('+(sliding?b.vx*4:0)+')'}><Bird color={color(i)}/></g>
   <text textAnchor="middle" y="-22" fontWeight="900" fontSize="15" stroke="white" strokeWidth="3" paintOrder="stroke" fill="#103457">{mine?'Bạn':i+1}</text>
   </>}
  </g>
 })}
 {!me.out&&s.phase==='aim'&&p>0&&<g transform={'translate('+me.x+' '+me.y+') rotate('+a+')'} stroke="#9e320d" strokeLinejoin="round">
 <path fill="#ff7d2d" strokeWidth="2" d={'M18 -4H'+(18+p)+'V-11L'+(34+p)+' 0 '+(18+p)+' 11V4H18Z'}/>
 </g>}
 </svg>
}
export default function Penguin(){
 const sound=useGameSounds('penguin:sound',soundFiles)
 const [code,room]=useState(()=>startCode('penguin'))
 const [page,go]=useState(code?'enter':'menu'),[mode,choose]=useState('solo'),[n,count]=useState(6),[arena,setArena]=useState('classic')
 const [s,set]=useState(null),[now,time]=useState(Date.now()),[error,warn]=useState(''),[busy,wait]=useState(false),[paused,setPaused]=useState(false)
 const [a,angle]=useState(270),[p,power]=useState(65)
 const local=useRef(),offset=useRef(0),seq=useRef(0),sending=useRef(false),pausedRef=useRef(false)
 pausedRef.current=paused
 function menu(){
  seq.current++;holdSeat('penguin','');room('');local.current=null;setPaused(false);set(null);go('menu');warn('');wait(false);sending.current=false
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 function update(g){
  const me=g.pieces?.[g.me]
  if(me&&g.phase==='aim'&&(s?.phase!=='aim'||s.round!==g.round||s.match!==g.match)){
   angle(g.moves[g.me]?deg(Math.cos(g.moves[g.me].a),Math.sin(g.moves[g.me].a)):deg(-me.x,-me.y))
   power(g.moves[g.me]?.p??65)
  }
  set(g);time(Date.now()+offset.current)
 }
 function solo(){
  const g=start(n,Date.now(),1,arena)
  offset.current=0;setPaused(false)
  local.current={...g,names:g.pieces.map(b=>b.i?'Máy '+b.i:'Bạn'),me:0,host:0}
  update({...local.current})
 }
 async function send(op,patch={}){
  if(sending.current)return
  const id=++seq.current
  if(op!=='sync'){sending.current=true;wait(true)}
  try{
   const r=op==='quick'?await joinAny('penguin',{arena}):await post('penguin/'+op,{code,arena,round:s?.round,match:s?.match,a:rad(a),p,...patch})
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!s){holdSeat('penguin',r.code);room(r.code)}
   offset.current=r.now-Date.now();update(r);warn('')
  }catch(e){
   if(id!==seq.current)return
   if(!s||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(id===seq.current){sending.current=false;wait(false)}}
 }
 useEffect(()=>{if(page==='enter'&&!s)send('join')},[page])
 function launch(){
  sound.prepare();sound.play('flip')
  if(s.code)return send('move')
  const g=local.current
  if(g.phase!=='aim')return
  for(const b of live(g))b.i?bot(g,b.i):move(g,0,rad(a),p)
  tick(g,Date.now());update({...g})
 }
 useEffect(()=>{
  function onKey(e){
   if(e.target.closest('input,textarea,select,dialog'))return
   if(!s||s.phase==='lobby')return
   if(!s.code&&!e.repeat&&(e.code==='KeyP'||e.code==='Escape')&&s.phase!=='end'){e.preventDefault();setPaused(v=>!v);return}
   if(pausedRef.current||s.phase!=='aim'||s.pieces[s.me]?.out||s.moves[s.me])return
   if(e.code==='ArrowLeft'||e.code==='KeyA'){e.preventDefault();angle(v=>(v+355)%360)}
   else if(e.code==='ArrowRight'||e.code==='KeyD'){e.preventDefault();angle(v=>(v+5)%360)}
   else if(e.code==='ArrowUp'||e.code==='KeyW'){e.preventDefault();power(v=>Math.min(100,v+5))}
   else if(e.code==='ArrowDown'||e.code==='KeyS'){e.preventDefault();power(v=>Math.max(0,v-5))}
   else if(e.key===' '||e.key==='Enter'){e.preventDefault();launch()}
  }
  window.addEventListener('keydown',onKey)
  return ()=>window.removeEventListener('keydown',onKey)
 },[s,a,p,busy])
 useEffect(()=>{
  if(!s||s.phase==='end'&&!s.code)return
  let stopped=false,t
  async function poll(){
   await send('sync')
   if(!stopped)t=setTimeout(poll,['lobby','end'].includes(s.phase)?1100:500)
  }
  if(s.code)t=setTimeout(poll,500)
  const hide=()=>{if(document.hidden&&!s.code&&s.phase!=='end')setPaused(true)}
  document.addEventListener('visibilitychange',hide)
  const timer=setInterval(()=>{
   if(pausedRef.current&&!s.code)return
   const now=Date.now()+offset.current
   time(now)
   if(local.current){
    if(s.phase==='slide'&&tick(local.current,now))update({...local.current})
    if(s.phase==='aim'&&s.pieces[0].out)launch()
   }
  },s.phase==='slide'?20:250)
  return ()=>{clearTimeout(t);clearInterval(timer);stopped=true;document.removeEventListener('visibilitychange',hide)}
 },[s?.code,s?.phase,s?.round,s?.host])
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="pengGame"><h1>Chim cánh cụt đẩy nhau</h1>
 <FindRoom code={code} type={room} busy={busy} request={send} back={menu}>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 if(!s)return <StartScreen path={path} start={()=>mode==='solo'?solo():go('online')}>
 <Choices title="Chế độ" value={mode} onChange={choose} options={[['solo','Đấu máy'],['online','Online','2–16 người']]}/>
 {mode==='solo'&&<Choices title="Số chim trên băng" value={n} onChange={count} options={[2,4,6,8,12,16].map(x=>[x,String(x)])} columns={3}/>}
 {<Choices title={mode==='solo'?'Sân băng':'Sân băng khi bạn mở phòng'} value={arena} onChange={setArena} options={ARENAS}/>}
 </StartScreen>
 const {phase,me,names}=s
 const can=phase==='aim'&&!paused&&!s.pieces[me].out&&!s.moves[me]
 return <main className={'pengGame '+(phase!=='lobby'?'pengLive':'')}>
 {error&&<p role="alert">{error}</p>}
 {s.code&&<div className="pengRow"><b>Phòng {s.code}</b>{phase!=='lobby'&&<Invite code={s.code} path={path}/>}</div>}
 {phase==='lobby'?<>
 <Invite code={s.code} path={path} people={names.map((name,i)=>({name,tag:'Chim '+(i+1)}))} host={s.host} me={me} size={16} busy={busy} change={s.host===me?v=>send('configure',v):undefined}
  rules={[['Sân băng',s.arena,ARENAS.map(v=>[v[0],v[1]]),'arena'],['Cỡ sân',({180:'Nhỏ',210:'Vừa',250:'Rộng',290:'Rất rộng'})[sizeFor(Math.max(2,names.length))]+' · tự đổi theo số người']]} note={ARENAS.find(v=>v[0]===s.arena)?.[2]}/>
 {s.host===me?<button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu…</p>}
 <ModeButton onClick={async()=>{s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </>:<div className="pengLayout">
 <div className="pengMain">
 <div className="pengRow"><b>Vòng {s.round}</b><b>🐧 {live(s).length}/{names.length}</b>{s.drift&&phase!=='end'&&<b>🌊 Trôi {['→','↘','↓','↙','←','↖','↑','↗'][Math.round(deg(s.drift.x,s.drift.y)/45)%8]}</b>}<b>{paused?'Tạm dừng':phase==='slide'?'Đang trượt':phase==='end'?'Kết thúc':s.code?Math.max(0,Math.ceil((s.until-now)/1000))+' giây':'Ngắm hướng'}</b>{!s.code&&phase!=='end'&&<button type="button" aria-label="Tạm dừng" onClick={()=>setPaused(v=>!v)}>{paused?'▶':'⏸'}</button>}<SoundButton sound={sound}/></div>
 <div className="pengStage">
 <Ice {...{s,now,a,p,can}} aim={(x,y)=>{angle(x);power(y)}}/>
 {paused&&phase!=='end'&&<div className="pengPause"><h2>Tạm dừng</h2><button type="button" className="primary" onClick={()=>setPaused(false)}>▶ Tiếp tục</button><button type="button" onClick={solo}>↻ Chơi lại</button></div>}
 </div>
 </div>
 <aside className="pengSide">
 {phase==='end'?<><h2>{s.winner<0?'Hòa nhau!':s.winner===me?'🏆 Bạn chiến thắng!':'🏆 '+names[s.winner]+' thắng!'}</h2>
 {me===s.host?<button className="primary" onClick={()=>s.code?send('start'):solo()}>Chơi lại</button>:<p>Chờ chủ phòng mở ván mới…</p>}</>:<>
 {can?<><p>Kéo từ chim vòng vàng<span className="keys-only"> hoặc dùng WASD / mũi tên</span></p>
 <label>Hướng {a}°<input aria-label="Hướng" type="range" min="0" max="359" value={a} onChange={e=>angle(+e.target.value)}/></label>
 <label>Lực {p}%<input aria-label="Lực" type="range" min="0" max="100" value={p} onChange={e=>power(+e.target.value)}/></label>
 <button className="primary" disabled={busy} onClick={launch}>Chốt hướng<kbd className="game-kbd keys-only">Space</kbd></button></>:<p>{s.pieces[me].out?'Bạn đã rơi xuống biển · Đang xem':phase==='slide'?'💨 Cả đàn cùng lao!':'Đã chốt · '+s.ready+'/'+live(s).length+' sẵn sàng'}</p>}</>}
 <div className={'pengPeople'+(names.length>8?' many':'')}>{names.map((name,i)=><span key={i} style={{borderColor:color(i),opacity:s.pieces?.[i].out ? .55 : 1}}>{i+1}. {name} {i===me?'(bạn)':''} {s.pieces?.[i].out?'🌊':''}</span>)}</div>
 <ModeButton onClick={async()=>{if(phase==='end'||await askUser('Rời trận đấu?'))s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </aside>
 </div>}
 </main>
}
