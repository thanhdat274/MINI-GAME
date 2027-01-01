import React,{useEffect,useRef,useState} from 'react'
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
import {start,advance,input,rank,courses,courseOf,length,skins,nameOf,setOwn,startOwn} from './rules.mjs'
import {decode,empty as blank,encode,has,kinds,problem,put,readDraft,sample,toCourse,SLOTS} from './own.mjs'
import Maker,{Share} from '../../ui/Maker'
import {shareLink} from '../../shareLink'
import {read,save} from '../../storage'
import {scene} from './scene.mjs'
import './dash.css'

const soundFiles={flip,match,miss,win}

const path='vuot-chuong-ngai-vat-3d'
const tools=[1,2,3,4,0].map(i=>[i,kinds[i][1],kinds[i][2]])
const skyOf=['#78d5ff','#ffc6e5','#a398ff','#7fe6dc','#ffd9e8','#ffdf9e','#3b3f86'],laneOf=['#5689e5','#9954d5','#595fcb','#2a8fa8','#d0608f','#c9803a','#6a49b8']
// Mười ô xếp hai hàng, chạy từ trái sang phải rồi xuống hàng dưới.
function Draw({draft,...rest}){
 return <Maker title="Tự vẽ đường" cols={5} rows={2} draft={draft} tools={tools} themes={courses.map(c=>c[0])} empty={blank} wrong={problem(draft)}
  ready="Chạy từ ô 1 tới ô 10. Chạy thử tới đích để lấy link." has={has} paint={(d,i,kind,{on})=>put(d,i,kind,on)} {...rest}>
  <rect width="5" height="2" fill={skyOf[draft.theme]}/>
  {Array.from({length:SLOTS},(_,i)=><g key={i} transform={`translate(${i%5} ${Math.floor(i/5)})`}>
   <rect y=".14" x=".02" width=".96" height=".72" rx=".08" fill={laneOf[draft.theme]} stroke="#fff" strokeWidth=".03"/>
   <text x=".12" y=".34" fontSize=".17" fontWeight="800" fill="#fff">{i+1}</text>
   <text x=".5" y=".66" fontSize=".4" textAnchor="middle">{draft.cells[i]==='0'?'':kinds[draft.cells[i]][1]}</text>
  </g>)}
 </Maker>
}
const progress=()=>{
 try{return JSON.parse(localStorage.getItem('dash-stars'))||{stars:0,keys:[]}}
 catch{return {stars:0,keys:[]}}
}
function follow(g){
 const mine=g.runners.find(b=>b.i===g.me)
 if(g.phase==='end')return rank(g)[0]
 return mine&&!mine.done?mine:rank(g).find(b=>!b.done)||mine||g.runners[0]
}
function Stage({game,clock,control,action,onPause,onRestart}){
 const canvas=useRef(),swipe=useRef(null),[failed,fail]=useState(false)
 const hooks=useRef({action,onPause,onRestart});hooks.current={action,onPause,onRestart}
 useEffect(()=>{
  let arena,frame
  try{arena=scene(canvas.current)}catch{fail(true);return}
  let preview,source
  function render(){
   const g=game.current
   if(!g?.runners)return
   if(source!==g){source=g;preview=structuredClone(g)}
   input(preview,g.me,control.current.lane,control.current.jump,control.current.dive)
   if(preview.phase==='race')advance(preview,Math.min(clock(),g.at+450))
   arena.paint(preview,follow(preview))
   frame=requestAnimationFrame(render)
  }
  render()
  return ()=>{cancelAnimationFrame(frame);arena.dispose()}
 },[])
 useEffect(()=>{
  const press=e=>{
   if(e.target.closest('input,select,dialog'))return
   const k=e.code
   if(!e.repeat&&(k==='KeyP'||k==='Escape')&&!game.current?.code){e.preventDefault();hooks.current.onPause?.();return}
   if(!e.repeat&&k==='KeyR'&&!game.current?.code){e.preventDefault();hooks.current.onRestart?.();return}
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space','ShiftLeft','ShiftRight'].includes(k))return
   e.preventDefault()
   if(!e.repeat)hooks.current.action(['ArrowLeft','KeyA'].includes(k)?-1:['ArrowRight','KeyD'].includes(k)?1:['ShiftLeft','ShiftRight','KeyS','ArrowDown'].includes(k)?'dive':0)
  }
  window.addEventListener('keydown',press)
  return ()=>window.removeEventListener('keydown',press)
 },[])
 function onDown(e){
  if(e.pointerType==='mouse')return
  swipe.current={id:e.pointerId,x:e.clientX,y:e.clientY,done:false}
 }
 function onMove(e){
  const s=swipe.current
  if(!s||s.id!==e.pointerId||s.done)return
  const dx=e.clientX-s.x,dy=e.clientY-s.y
  if(Math.hypot(dx,dy)<28)return
  s.done=true
  if(Math.abs(dx)>Math.abs(dy))hooks.current.action(dx>0?1:-1)
  else hooks.current.action(dy<0?0:'dive')
 }
 function onUp(e){if(swipe.current?.id===e.pointerId)swipe.current=null}
 return failed?<p role="alert">Không mở được WebGL 2. Hãy bật tăng tốc đồ họa để chơi.</p>:<canvas aria-label="Đường đua 3D" ref={canvas} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}/>
}
export default function Dash(){
 const sound=useGameSounds('dash:sound',soundFiles)
 const [code,room]=useState(()=>startCode('dash'))
 const [page,go]=useState(code?'enter':'menu'),[asked]=useState(()=>new URLSearchParams(location.search).get('duong')),[gift]=useState(()=>decode(asked)),[mode,choose]=useState(gift?'gift':'solo'),[n,count]=useState(12)
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false),[paused,setPaused]=useState(false)
 const [stars,reward]=useState(()=>progress().stars),[skin,wear]=useState(0)
 const [draft,draw]=useState(()=>readDraft(read('dash-ve'))),[from,begin]=useState(draft?'draft':'sample')
 const sheet=gift?.code||read('dash-ve:ma')||'',[drawn,pickOwn]=useState(false)
 const edit=v=>{draw(v);save('dash-ve',JSON.stringify(v))}
 const giftKey='dash-duong:'+gift?.code,[best,keep]=useState(()=>Number(read(giftKey))||0)
 const game=useRef(null),offset=useRef(0),seq=useRef(0),pending=useRef(false),control=useRef({}),request=useRef(),pausedAt=useRef(0),pausedRef=useRef(false)
 pausedRef.current=paused
 const clock=()=>Date.now()+offset.current
 function togglePause(force){
  const g=game.current
  if(!g||g.code||g.phase==='end')return
  const next=typeof force==='boolean'?force:!pausedRef.current
  if(next===pausedRef.current)return
  if(next)pausedAt.current=Date.now()
  else if(pausedAt.current){
   const delta=Date.now()-pausedAt.current
   g.at+=delta;g.begin+=delta;if(g.until)g.until+=delta;pausedAt.current=0
  }
  pausedRef.current=next;setPaused(next)
 }
 function menu(){
  seq.current++;pausedAt.current=0;pausedRef.current=false;setPaused(false);go(game.current?.own&&!game.current.code&&mode==='own'?'make':'menu');game.current=null;set(null);wait(false);pending.current=false
  holdSeat('dash','');room('');warn('')
  if(location.search)history.replaceState(null,'','/'+path)
 }
 function update(g){
  const key=[g.match,g.round,g.begin].join('-')
  const mine=g.runners?.find(b=>b.i===g.me)
  if(mine&&control.current.key!==key)control.current={key,lane:mine.lane,jump:mine.jump,dive:mine.dive||0}
  if(g.own&&!g.code&&mode==='own'&&g.phase==='end'&&mine?.time)save('dash-ve:ma',encode(draft,mine.time))
  if(g.own&&!g.code&&mode==='gift'&&g.phase==='end'&&mine?.time&&(!best||mine.time<best)){keep(mine.time);save(giftKey,String(mine.time))}
  if(!g.own&&['break','end'].includes(g.phase)&&g.order.includes(g.me)){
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
  offset.current=0;pausedAt.current=0;pausedRef.current=false;setPaused(false)
  const own=mode==='own'||mode==='gift'
  if(own)setOwn(toCourse(mode==='own'?draft:gift.draft))
  update({...(own?startOwn:start)(n,Date.now(),ids.slice(1)),names:ids.map(i=>i?'Máy '+i:'Bạn'),skins:ids.map(i=>i?i%6:skin),me:0,host:0})
 }
 async function make(){
  if(from!=='draft'){
   if(draft&&!await askUser('Bản đang vẽ dở sẽ bị thay. Vẽ bản mới?'))return
   edit(from==='blank'?blank():sample());begin('draft')
  }
  go('make')
 }
 async function send(op,extra={}){
  if(pending.current)return
  if(op!=='sync'){pending.current=true;wait(true)}
  const id=++seq.current,g=game.current
  try{
   const data={code,skin,match:g?.match,round:g?.round,lane:control.current.lane,jump:control.current.jump,dive:control.current.dive,own:drawn?sheet:'',...extra}
   const r=op==='quick'?await joinAny('dash',{skin,own:data.own}):await post('dash/'+op,data)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!g){room(r.code);holdSeat('dash',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   if(r.course)setOwn(toCourse(decode(r.course).draft))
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
  if(!g||pausedRef.current||g.phase!=='race'||!g.runners.some(b=>b.i===g.me&&!b.done))return
  if(dir==='dive')c.dive=(c.dive||0)+1
  else if(dir)c.lane=Math.max(-2,Math.min(2,c.lane+dir))
  else c.jump++
  if(g.code)request.current('sync')
  else input(g,g.me,c.lane,c.jump,c.dive)
 }
 useEffect(()=>{if(page==='enter'&&!game.current)send('join')},[page])
 useEffect(()=>{
  if(!s||s.phase==='end'&&!s.code)return
  if(!s.code){
   const hide=()=>{if(document.hidden)togglePause(true)}
   const onModal=e=>{if(e.detail?.open)togglePause(true)}
   document.addEventListener('visibilitychange',hide)
   window.addEventListener('choivui:modal',onModal)
   const timer=setInterval(()=>{
    const g=game.current
    if(!g||pausedRef.current||document.querySelector('dialog[open]'))return
    advance(g,clock());update({...g})
   },50)
   return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hide);window.removeEventListener('choivui:modal',onModal)}
  }
  let stop=false,t
  async function poll(){
   await request.current('sync')
   if(!stop)t=setTimeout(poll,s.phase==='race'?300:900)
  }
  t=setTimeout(poll,350)
  return ()=>{stop=true;clearTimeout(t)}
 },[s?.code,s?.phase,s?.host])
 if(!s&&page==='make')return <Draw draft={draft} change={edit} test={solo} leave={()=>{begin('draft');go('menu')}}/>
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="dashGame"><h1>Vượt chướng ngại vật 3D</h1>
 <FindRoom code={code} type={room} busy={busy} request={send} back={menu}><p>2–30 người · Máy bổ sung nếu chưa đủ 6 người</p>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 if(!s)return <StartScreen path={path} start={()=>mode==='online'?go('online'):mode==='own'?make():solo()}>
 <Choices title="Chế độ" value={mode} onChange={choose} columns={gift?2:3} options={[...gift?[['gift','Đường bạn đố',gift.time.toFixed(1)+' giây là hòa']]:[],['solo','Đấu máy','3 vòng loại'],['own','Tự vẽ đường','Gửi link'],['online','Online','2–30 người']]}/>
 {asked&&!gift&&<p className="entry-note" role="alert">Link đường chạy bị hỏng hoặc thiếu. Hãy xin lại link.</p>}
 {mode==='own'&&<><Choices title="Bắt đầu từ" value={from} onChange={begin} options={[...draft?[['draft','Bản đang vẽ','Vẽ tiếp']]:[],['sample','Đường mẫu','Sửa cho nhanh'],['blank','Bảng trống','Tự vẽ hết']]}/><p className="entry-note">Vẽ xong phải tự chạy tới đích một lần thì mới có link để gửi và chọn được trong phòng online.</p></>}
 {mode==='gift'&&<p className="entry-note">Người vẽ chạy hết {gift.time.toFixed(2)} giây. {best?'Kỷ lục của bạn: '+best.toFixed(2)+' giây.':'Bạn nhanh hơn được không?'}</p>}
 {['solo','gift'].includes(mode)&&<Choices title="Số vận động viên" value={n} onChange={count} options={[6,12,20,30].map(x=>[x,String(x)])}/>}
 {mode==='online'&&sheet&&<Choices title="Đường đua khi bạn mở phòng" value={drawn} onChange={pickOwn} options={[[false,'Ngẫu nhiên','3 vòng, loại dần'],[true,gift?'🎁 Đường bạn đố':'✎ Đường tự vẽ','Một vòng, ai về trước thắng']]}/>}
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
 <h2>Phòng {s.code}</h2>
 <Invite code={s.code} path={path} people={names} host={host} me={me} size={30}
  busy={busy} change={host===me&&(s.course||sheet)?v=>send('configure',{own:v.own?s.course||sheet:''}):undefined}
  rules={[['Đường đua',!!s.course,[[false,'Ngẫu nhiên'],[true,'✎ Đường tự vẽ']],'own'],['Số vòng',s.course?'1 vòng':'3 vòng, loại dần'],['Số người tối thiểu','6, máy bù chỗ trống'],['Mỗi vòng','48 giây']]}/>
 {host===me?<button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>Bắt đầu đua</button>:<p>Đợi chủ phòng xuất phát…</p>}
 </>:<>
 <div className="dashHud"><b>{s.own?'':(round===2?'Chung kết':'Vòng '+(round+1))+' · '}{nameOf(courseOf(s))}</b><span>🏁 {order.length}/{s.limit}</span><span>⏱ {Math.ceil(48-s.time)}s</span>{!s.code&&phase!=='end'&&<button type="button" aria-label="Tạm dừng" onClick={()=>togglePause()}>{paused?'▶':'⏸'}</button>}<SoundButton sound={sound}/></div>
 <div className="dashStage">
 <Stage {...{game,clock,control,action}} onPause={()=>togglePause()} onRestart={solo}/>
 <div className="dashStatus">{focus.i===me?'Hạng '+(sorted.indexOf(mine)+1)+'/'+sorted.length:'Xem '+names[focus.i]} · {Math.max(0,Math.ceil(length(courseOf(s))-focus.z))} m</div>
 {paused&&phase!=='end'&&<div className="dashPause"><h2>Tạm dừng</h2><button type="button" className="primary" onClick={()=>togglePause(false)}>▶ Tiếp tục</button><button type="button" onClick={solo}>↻ Chơi lại (R)</button></div>}
 {phase==='race'&&!paused&&remain>0&&<strong>{remain}</strong>}
 {phase==='race'&&!paused&&!!mine?.stun&&<strong>Về cờ!</strong>}
 {phase==='race'&&!paused&&mine?.done&&<strong>{s.own?'Về đích!':'Qua vòng!'}</strong>}
 {phase==='break'&&<strong>{qualified?'Qua vòng! +1 ⭐':'Đã bị loại'}<small>Vòng tiếp theo sắp bắt đầu</small></strong>}
 {phase==='end'&&s.own&&!s.code&&<strong>{mine.time?mine.time.toFixed(2)+' giây':'Hết giờ!'}<small>{!mine.time?'Chưa tới đích':mode==='own'?'Mốc cho người chơi · hạng '+mine.done:mine.time<gift.time?'🏆 Bạn thắng người vẽ!':'Người vẽ: '+gift.time.toFixed(2)+' giây'}</small></strong>}
 {phase==='end'&&(!s.own||s.code)&&<strong>🏆 {s.winner===me?'Bạn chiến thắng!':names[s.winner]+' thắng!'}<small>{s.own?mine.time?'Bạn chạy '+mine.time.toFixed(2)+' giây':'Bạn chưa tới đích':'Trang phục · '+stars+' ⭐'}</small></strong>}
 </div>
 {phase==='end'?<><div className="dashEnd">{s.own&&!s.code&&mode==='own'&&mine.time&&<Share send={()=>shareLink('Vượt chướng ngại vật 3D','Đố bạn chạy đường mình vẽ nhanh hơn '+mine.time.toFixed(2)+' giây!',location.origin+'/'+path+'?duong='+encode(draft,mine.time))}/>}{host===me?<button className="primary" onClick={()=>s.code?send('start'):solo()}>Chơi lại</button>:<p>Chờ chủ phòng mở ván mới</p>}</div>
 <p>{sorted.map((b,i)=>(i+1)+'. '+names[b.i]).join(' · ')}</p></>:mine?<>
 <div className="dashKeys">{[[-1,'←'],[1,'→'],[0,'Nhảy ↑'],['dive','Lao ⚡']].map(([dir,label])=><button key={dir} onClick={()=>action(dir)}>{label}</button>)}</div>
 <small className="keys-only">Tự chạy · A/D hoặc ←→ đổi làn · Space nhảy · Shift/S lao trên không{!s.code?' · P tạm dừng · R chơi lại':''}</small></>:<p>Bạn đã bị loại · Đang xem cuộc đua</p>}
 </>}
 <div><ModeButton onClick={async()=>{if(['lobby','end'].includes(phase)||!mine||await askUser('Rời cuộc đua?'))s.code?send('leave'):menu()}}>{s.code?'Rời phòng':s.own&&mode==='own'?'✎ Sửa đường':'⚙ Đổi chế độ'}</ModeButton></div>
 </main>
}
