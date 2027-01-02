import React,{useState,useEffect,useRef} from 'react'
import { later } from '../../later'
import ModeButton from '../../ModeButton'
import {fruits,boxes,tools,aim,drop,use,run,line,duelTicks,countdown} from './rules.mjs'
import Field,{Icon} from './Field'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import {joinAny,holdSeat} from '../../rooms'
import {FindRoom,Entering} from '../../RoomLobby'
import SoundButton from '../../SoundButton'
import Invite from '../ship/Invite'
// Đấu 1v1 online. Trình duyệt tự chạy hộp của mình rồi gửi thao tác, máy chủ chạy lại đúng các thao tác đó để tính điểm.
export default function Duel({invited,box,sound,back}){
 const [page,set]=useState(invited?'enter':'find'),[code,type]=useState(invited||''),[busy,lock]=useState(false),[error,warn]=useState('')
 const [room,show]=useState(null),[,paint]=useState(0)
 const board=useRef(null),ops=useRef([]),origin=useRef(0),effects=useRef([]),pointer=useRef(null),audio=useRef(sound)
 audio.current=sound
 const g=board.current,game=room?.game,seat=room?.seat
 const target=()=>Math.max(0,Math.min(duelTicks,Math.floor((performance.now()-origin.current)*.12)))
 function accept(r){
  show(r);type(r.code)
  if(!r.game)return set('wait')
  if(r.game.board){
   // Hộp trên máy chủ mới là hộp thật. Các thao tác chưa gửi được chạy lại lên trên.
   if(!board.current)origin.current=performance.now()-r.game.elapsed
   board.current=r.game.board
   ops.current=ops.current.filter(o=>o[0]>=r.game.tick)
   if(!r.game.end)run(board.current,ops.current,target())
  }else ops.current=ops.current.filter(o=>o[0]>=r.game.tick)
  set(r.game.end?'end':'play')
 }
 async function request(op){
  if(busy)return
  lock(true);warn('')
  try{
   const data={code,box}
   const r=op==='quick'?await joinAny('orchard',data):await post('orchard/'+op,data)
   if(op==='leave')return back()
   board.current=null;ops.current=[];effects.current=[]
   holdSeat('orchard',r.code)
   history.replaceState(null,'','/tha-trai-cay?phong='+r.code)
   accept(r)
  }catch(e){
   if(page==='enter')return back(errorText(e))
   warn(errorText(e))
  }finally{lock(false)}
 }
 useEffect(()=>{if(page==='enter')request('join')},[])
 useEffect(()=>{
  if(busy||!['wait','play'].includes(page))return
  let timer,stopped=false
  async function poll(){
   const b=board.current,tick=b?.tick||0
   try{
    const r=await post('orchard/sync',{code,tick,ops:ops.current.filter(o=>o[0]<tick),full:!b})
    if(stopped)return
    warn(old=>old.startsWith('Đang kết nối')?'':old)
    accept(r)
    if(r.game?.end)return
   }catch(e){
    if(stopped)return
    if([403,404].includes(e.status))return back(errorText(e))
    warn('Đang kết nối lại…')
   }
   if(!stopped)timer=later(poll,page==='wait'?1000:1200)
  }
  timer=later(poll,page==='wait'?600:1000)
  return()=>{stopped=true;timer?.()}
 },[page,busy,code])
 function act(name){
  const b=board.current
  if(page!=='play'||!b||b.end||b.tick>=duelTicks||performance.now()<origin.current)return
  const op=[b.tick,name,b.aim]
  if(name==='drop'?!drop(b):!use(b,name))return
  ops.current.push(op)
  audio.current.play(name==='drop'?'flip':'match')
 }
 useEffect(()=>{
  if(page!=='play')return
  let frame,last=performance.now(),serial=0
  const merge=e=>{effects.current.push({...e,life:.8,id:'d'+last+'-'+(++serial)});audio.current.play(e.k>=10?'win':'match')}
  function loop(now){
   const b=board.current
   effects.current=effects.current.filter(e=>(e.life-=Math.min(.1,(now-last)/1000))>0);last=now
   // Vừa quay lại thẻ thì chạy bù dần, mỗi khung hình tối đa 5 giây của ván.
   if(b)run(b,[],Math.min(target(),b.tick+600),merge)
   if(effects.current.length>30)effects.current=effects.current.slice(-30)
   paint(n=>n+1)
   frame=requestAnimationFrame(loop)
  }
  function keyboard(e){
   if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||!board.current)return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.code==='KeyA'||e.code==='KeyD'){e.preventDefault();aim(board.current,board.current.aim+(e.key==='ArrowLeft'||e.code==='KeyA'?-10:10))}
   else if(e.code==='Space'&&!e.repeat){e.preventDefault();act('drop')}
   else if(e.code==='Digit1'&&!e.repeat){e.preventDefault();act('shake')}
   else if(e.code==='Digit2'&&!e.repeat){e.preventDefault();act('clear')}
  }
  window.addEventListener('keydown',keyboard)
  frame=requestAnimationFrame(loop)
  return()=>{cancelAnimationFrame(frame);pointer.current=null;window.removeEventListener('keydown',keyboard)}
 },[page])
 useEffect(()=>{if(page==='end')audio.current.play(game.winner===seat?'win':'miss')},[page])
 function move(e){
  if(page!=='play'||!g||(pointer.current!==e.pointerId&&(pointer.current!==null||e.pointerType!=='mouse')))return
  const rect=e.currentTarget.getBoundingClientRect()
  aim(g,(e.clientX-rect.left)*360/rect.width)
 }
 if(page==='enter')return <Entering/>
 const status=error&&<span role="status">{error}</span>
 const leave=<ModeButton disabled={busy} onClick={async()=>{if(page==='wait'||await askUser('Rời trận sẽ tính thua. Bạn vẫn rời?'))request('leave')}}>Rời phòng</ModeButton>
 if(page==='find'||page==='wait')return <main className="orchard orchardRoom" onPointerDownCapture={()=>sound.prepare()}>
  <h1>Thả trái cây · Đấu online</h1>
  {page==='find'?<FindRoom code={code} type={type} busy={busy} request={request} back={()=>back()}>
   <small>120 giây, hai người cùng thứ tự quả. Tràn hộp trước là thua, hết giờ so điểm.</small>
  </FindRoom>:<>
   <h2>Phòng chờ</h2><p>Trận bắt đầu ngay khi đối thủ vào.</p>
   <Invite code={code} path="tha-trai-cay" people={room.names} me={seat} size={2} rules={[['Hộp',boxes[room.box][0]],['Thời gian','120 giây'],['Tràn hộp','Thua ngay']]}/>
   {leave}
  </>}
  {status}
 </main>
 if(!g)return <Entering/>
 const wait=origin.current-performance.now(),left=Math.ceil((duelTicks-g.tick)/120),rival=1-seat
 return <main className="orchard orchardActive orchardDuel" onClickCapture={()=>sound.prepare()}>
  <div className="orchardBar orchardVersus">
   <b><small>Bạn</small>{page==='end'?game.scores[seat]:g.score}</b><b><small>{room.names[rival]}</small>{game.scores[rival]}</b>
   <span className="orchardRival"><svg viewBox="0 0 360 510" aria-label={'Hộp của '+room.names[rival]}>
    <path d={'M0 '+line+'H360'} stroke="#d63349" strokeWidth="6"/>
    {game.rival.map(([k,x,y],i)=><circle key={i} cx={x} cy={y} r={fruits[k][1]} fill={fruits[k][2]} stroke="#593447" strokeWidth="4"/>)}
   </svg></span>
   <span><small>Tiếp</small><Icon k={g.next}/></span>
   <b><small>Giờ</small>{left}s</b>
   <SoundButton sound={sound}/>
  </div>
  <div className="orchardDuelStage">
  <div className="orchardBox">
   <svg viewBox="0 0 360 510" aria-label="Hộp thả trái cây"
    onPointerDown={e=>{if(page!=='play'||pointer.current!==null||e.button!==0)return;pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);move(e)}}
    onPointerMove={move}
    onPointerUp={e=>{if(pointer.current===e.pointerId){move(e);pointer.current=null;act('drop')}}}
    onLostPointerCapture={e=>{if(pointer.current===e.pointerId)pointer.current=null}}>
    <Field g={g} effects={effects.current}/>
    {page==='play'&&wait>0&&<text x="180" y="260" style={{fontSize:64}}>{Math.min(countdown/1000,Math.ceil(wait/1000))}</text>}
    {page==='play'&&(g.end||g.tick>=duelTicks)&&<text x="180" y="260">{g.end?'Hộp đã tràn!':'Hết giờ!'} Chờ kết quả…</text>}
   </svg>
   {page==='end'&&<div className="orchardOverlay"><div>
    <h2>{game.winner<0?'Hòa!':game.winner===seat?'🏆 Bạn thắng!':room.names[rival]+' thắng!'}</h2>
    <b>{game.scores[seat]} – {game.scores[rival]}</b>
    <p>{game.forfeit?'Có người rời trận':game.over[seat]?'Hộp của bạn tràn trước':game.over[rival]?'Hộp đối thủ tràn trước':'Hết giờ, so điểm'}</p>
    <button className="orchardGo" disabled={busy} onClick={()=>request('again')}>Đấu lại cùng phòng</button>
    <ModeButton onClick={()=>back()}>⚙ Đổi chế độ</ModeButton>
   </div></div>}
  </div>
  <aside className="orchardRivalBig">
   <b>{room.names[rival]} · {game.scores[rival]}</b>
   <div className="orchardBox"><svg viewBox="0 0 360 510" aria-label={'Hộp của '+room.names[rival]}>
    <path d={'M0 '+line+'H360'} stroke="#d63349" strokeWidth="4" strokeDasharray="8 6"/>
    {game.rival.map(([k,x,y],i)=><circle key={i} cx={x} cy={y} r={fruits[k][1]} fill={fruits[k][2]} stroke="#593447" strokeWidth="4"/>)}
   </svg></div>
  </aside>
  </div>
  <div className="orchardTools">{Object.entries(tools).map(([id,[icon,label]],idx)=><button key={id} disabled={page!=='play'||!g.tools[id]} onClick={()=>act(id)}>{icon} {label} ×{g.tools[id]} <kbd>{idx+1}</kbd></button>)}</div>
  {page==='play'&&<div className="orchardLeave">{leave}</div>}
  {status}
 </main>
}
