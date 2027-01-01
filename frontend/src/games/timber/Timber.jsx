import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import GameSelect from '../../ui/GameSelect'
import StartScreen,{Choices} from '../../StartScreen'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {askUser} from '../../ask'
import {read,save} from '../../storage'
import SoundButton from '../../SoundButton'
import {modes,colors,layersFor,start,play,bot,tick,choices,slots,friction,margin} from './rules.mjs'
import {mount} from './scene'
import './timber.css'

const path='rut-go'
function Stage(props){
 const canvas=useRef(),ref=useRef()
 ref.current=props
 useEffect(()=>mount(canvas.current,ref),[])
 return <canvas ref={canvas} aria-label="Tháp gỗ 3D"/>
}
export default function Timber({player}){
 const bestKey='timber:best:'+player.type+':'+player.name
 const [mode,setMode]=useState(0),[variant,setVariant]=useState(0),[skin,setSkin]=useState(0)
 const [n,count]=useState(2),[seconds,limit]=useState(20),[level,difficulty]=useState(1)
 const [code,type]=useState(()=>startCode('timber')),[online,lobby]=useState(!!code)
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const [selected,select]=useState(null),[probe,test]=useState(0),[now,time]=useState(Date.now)
 const [muted,mute]=useState(false),[paused,setPaused]=useState(false),[best,record]=useState(()=>Number(read(bestKey))||15)
 const audio=useRef(),last=useRef(0),lock=useRef(false),offset=useRef(0),request=useRef(),seq=useRef(0),pauseAt=useRef(0)
 const g=s?.game,rule=mode===3?variant:mode
 function togglePause(){
  if(!g||s?.code||g.phase!=='play')return
  setPaused(p=>{
   if(!p){pauseAt.current=Date.now();return true}
   const dt=Date.now()-pauseAt.current
   if(g.until){const next=structuredClone(g);next.until+=dt;set({...s,game:next})}
   return false
  })
 }
 function enable(){
  if(window.AudioContext&&!muted){
   audio.current??=new AudioContext()
   audio.current.resume()
  }
 }
 function sound(speed){
  const a=audio.current
  if(!a||muted||a.currentTime-last.current<.07)return
  const t=last.current=a.currentTime,o=a.createOscillator(),gain=a.createGain()
  o.type='triangle';o.frequency.setValueAtTime(440+Math.random()*210,t);o.frequency.exponentialRampToValueAtTime(115,t+.065)
  gain.gain.setValueAtTime(Math.min(.16,speed*.036),t);gain.gain.exponentialRampToValueAtTime(.001,t+.1)
  o.connect(gain).connect(a.destination);o.start();o.stop(t+.11)
 }
 useEffect(()=>()=>{audio.current?.close();audio.current=null},[])
 function menu(){
  seq.current++;lock.current=false;wait(false);set(null);type('');lobby(false);warn('');offset.current=0
  holdSeat('timber','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(lock.current)return
  const id=++seq.current
  if(op!=='sync'){lock.current=true;wait(true)}
  try{
   const data={code,mode:rule,seconds,...patch}
   const r=op==='quick'?await joinAny('timber',data):await post('timber/'+op,data)
   if(seq.current!==id)return
   if(r.left)return menu()
   if(!s){
    type(r.code);holdSeat('timber',r.me<0?'':r.code)
    history.replaceState(null,'','/'+path+'?phong='+r.code)
   }
   offset.current=r.now-Date.now();set(r);warn('')
  }catch(e){
   if(seq.current!==id)return
   if([403,404].includes(e.status)){menu();lobby(true)}
   warn(errorText(e))
  }finally{if(seq.current===id){lock.current=false;wait(false)}}
 }
 request.current=send
 useEffect(()=>{if(code)send('join')},[])
 useEffect(()=>{
  if(!s?.code)return
  let stop=false,t
  async function poll(){await request.current('sync');if(!stop)t=setTimeout(poll,850)}
  t=setTimeout(poll,800)
  return ()=>{stop=true;clearTimeout(t)}
 },[s?.code])
 function local(){
  setPaused(false)
  const size=mode===0?1:mode===1?2:n
  set({game:start(size,mode,Date.now(),seconds,(g?.match||0)+1),names:Array.from({length:size},(_,i)=>mode===1&&i?'Máy':'Người '+(i+1)),me:0,host:0})
 }
 function move(d){
  const data={rev:g.rev,match:g.match,...d}
  if(s.code)return send('move',data)
  const game=structuredClone(g)
  play(game,g.turn,data,Date.now())
  set({...s,game})
 }
 useEffect(()=>{
  select(null)
  if(!g)return
  time(Date.now()+offset.current)
  // Tháp đông người dựng sẵn cao hơn, trừ phần đó ra để kỷ lục không tự tăng.
  const top=g.best-layersFor(g.scores.length)+15
  if(top>best){record(top);save(bestKey,top)}
  if(g.phase==='end'||paused)return
  if(!s.code&&g.mode===1&&g.turn===1){
   const t=setTimeout(()=>move(bot(g,level)),1100)
   return ()=>clearTimeout(t)
  }
  if(!g.until&&g.phase!=='fall')return
  const timer=setInterval(()=>{
   const t=Date.now()+offset.current
   time(t)
   if(!s.code){
    const game=structuredClone(g)
    if(tick(game,t))set({...s,game})
   }
  },150)
  return ()=>clearInterval(timer)
 },[g?.match,g?.rev,paused])
 if(!s&&!online)return <StartScreen path={path} start={()=>{enable();mode===3?lobby(true):local()}}>
 <Choices title="Chế độ" columns={2} options={modes.map((v,i)=>[i,v])} value={mode} onChange={setMode}/>
 {mode===3&&<Choices title="Luật phòng" columns={2} options={[0,4,5,6].map(i=>[i,modes[i]])} value={variant} onChange={setVariant}/>}
 {mode===1&&<Choices title="Độ khó" options={['Dễ','Vừa','Khó'].map((v,i)=>[i,v])} value={level} onChange={difficulty}/>}
 {mode>=2&&mode!==3&&<GameSelect label="Người chơi chung máy" value={n} options={Array.from({length:11},(_,i)=>[i+2,String(i+2)])} onChange={count}/>}
 {rule===4&&<Choices title="Thời gian mỗi lượt" options={[10,20,30].map(v=>[v,v+' giây'])} value={seconds} onChange={limit}/>}
 <p>🏆 Kỷ lục trên máy · {best} tầng</p>
 </StartScreen>
 const alert=error&&<p role="alert">{error}</p>
 if(!s)return <main className="timber"><h2>Rút gỗ 3D</h2><FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 const {me,host,names}=s
 async function leave(){
  if(g?.phase==='play'&&me>=0&&!await askUser('Rời ván rút gỗ?'))return
  if(s.code&&me>=0)send('leave')
  else menu()
 }
 if(!g)return <main className="timber"><h2>Phòng {code}</h2>{alert}
 <Invite code={code} path={path} people={names} host={host} me={me} size={12} busy={busy} change={host===me?v=>send('configure',v):undefined}
  rules={[['Thể thức',s.mode,[0,4,5,6].map(i=>[i,modes[i]]),'mode'],s.mode===4&&['Thời gian mỗi lượt',s.seconds,[10,20,30].map(v=>[v,v+' giây']),'seconds'],['Tháp gỗ',layersFor(names.length)+' tầng · theo số người']]}/>
 {host===me?<button className="primary" disabled={busy||names.length<2} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>{me<0?'Khán giả · ':''}Chờ chủ phòng bắt đầu</p>}
 <ModeButton onClick={leave}>Rời phòng</ModeButton></main>
 const act=g.phase==='play'&&!busy&&!paused&&(s.code?g.turn===me:g.mode!==1||!g.turn)
 const watch=s.code&&(me<0||!g.alive.includes(me))
 const ids=choices(g),id=ids.includes(selected)?selected:null
 const pull=(id,force)=>act&&move({id,force})
 const rank=names.map((_,i)=>i).sort((a,b)=>Number(b===g.winner)-Number(a===g.winner)||Number(g.alive.includes(b))-Number(g.alive.includes(a))||g.scores[b]-g.scores[a])
 return <main className="timber" onPointerDown={enable}>
 <div className="tbBar"><b>{modes[g.mode]} {s.code&&'· '+code}</b><span>{g.rows.length} tầng · 🏆 {best}</span>
 <div style={{display:'flex',gap:6,alignItems:'center'}}>
  {!s.code&&g.phase==='play'&&<button type="button" onClick={togglePause} aria-label={paused?'Tiếp tục':'Tạm dừng'}>{paused?'▶':'⏸'}</button>}
  <SoundButton sound={{enabled:!muted,toggle:()=>mute(!muted)}}/>
 </div></div>
 <div className="tbGrid">
 <div className="tbScene">
 <Stage {...{g,skin,act,select,selected:id,probe,pull,sound}}/>
 <span>{margin(g.rows)<.5?'⚠ Tháp lung lay':'◆ Cân bằng'}</span>
 <GameSelect ariaLabel="Chất liệu" value={skin} options={['Gỗ','Băng','Pha lê','Cầu vồng'].map((v,i)=>[i,v])} onChange={v=>setSkin(+v)}/>
 <small>Kéo để xoay · Chụm để zoom</small>
 </div>
 <div className="tbPanel">{alert}
 {g.phase==='play'?<>
 <h2>{watch?'👁 Đang xem · ':''}{s.code&&me===g.turn?'Đến lượt bạn':'Lượt '+names[g.turn]} {g.until>0&&' · '+Math.max(0,Math.ceil((g.until-now)/1000))+'s'}</h2>
 {g.held===null?<><p>{g.mode===5?(g.exact?'Tìm thanh số '+(g.target+1):'Chọn màu '+colors[g.target]):'Chạm một thanh rồi kéo dọc theo thanh.'}</p>
 {act&&<><GameSelect ariaLabel="Chọn thanh" value={id??''} options={[['','Chọn thanh theo số'],...ids.map(v=>[v,'#'+(v+1)+' · Tầng '+(1+g.rows.findIndex(row=>row.includes(v)))])]} onChange={v=>select(v===''?null:+v)}/>
 {id!==null&&<><p>Độ khít {Math.round(100*friction(g,id))}%</p>
 <div className="tbActions"><button onClick={()=>{test(performance.now()+630);sound(2)}}>Thử độ lỏng</button>
 <button className="primary" onClick={()=>pull(id,.07)}>Rút nhẹ</button></div></>}</>}
 </>:<><p>Đặt thanh #{g.held+1} lên đỉnh</p>
 {act&&<div className="tbActions">{slots(g).map(slot=><button className="primary" key={slot} onClick={()=>move({slot})}>{['Ô 1','Giữa','Ô 3'][slot]}</button>)}</div>}</>}
 </>:<>
 <h2>{g.reason} · {names[g.loser]}</h2>
 {g.phase==='fall'?<p>Dựng tháp mới sau {Math.max(0,Math.ceil((g.restart-now)/1000))}s</p>:<>
 <p>🏆 {g.winner>=0?names[g.winner]+' chiến thắng':g.moves+' lượt thành công'} · {g.best} tầng</p>
 {me===host&&<button className="primary" disabled={busy} onClick={()=>s.code?send('start'):local()}>Chơi lại</button>}
 </>}
 </>}
 <div className="tbRank">{rank.map(i=><div key={i} className={g.phase==='play'&&i===g.turn?'current':''}><span>{!g.alive.includes(i)?'✕ ':''}{names[i]}{s.code&&me===i?' (bạn)':''}</span><b>{g.scores[i]}</b></div>)}</div>
 <ModeButton disabled={busy} onClick={leave}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </div></div></main>
}
