import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import {advance,hit,start,shots,courts,team,progress,windowOf} from './rules.mjs'
import {weathers} from '../../climate.mjs'
import Court from './Court'
import './badminton.css'
const path='cau-long-sieu-cap'
const buttons=[['KeyA','KeyS','KeyD','KeyF'],['KeyJ','KeyK','KeyL','Semicolon']]
export default function Badminton(){
 const [mode,choose]=useState(0),[size,format]=useState(2),[goal,target]=useState(5),[sets,series]=useState(1)
 const [court,pick]=useState(0),[level,difficulty]=useState(1),[coop,pair]=useState(false),[weather,blow]=useState(0)
 const [code,type]=useState(()=>startCode('badminton')),[online,lobby]=useState(!!code)
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const [now,time]=useState(Date.now),[muted,mute]=useState(false),[paused,pause]=useState(false)
 const gameRef=useRef(),action=useRef(),lastShot=useRef(''),pauseAt=useRef()
 const audio=useRef(),last=useRef(0),lock=useRef(false),offset=useRef(0),request=useRef(),seq=useRef(0)
 const g=s?.game
 gameRef.current=g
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
  pause(false)
  seq.current++;lock.current=false;wait(false);set(null);type('');lobby(false);warn('');offset.current=0
  holdSeat('badminton','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(lock.current)return
  const id=++seq.current
  if(op!=='sync'){lock.current=true;wait(true)}
  try{
   const data={code,size,goal,sets,court,weather,...patch}
   const r=op==='quick'?await joinAny('badminton',data):await post('badminton/'+op,data)
   if(seq.current!==id)return
   if(r.left)return menu()
   if(!s){
    type(r.code);holdSeat('badminton',r.me<0?'':r.code)
    history.replaceState(null,'','/'+path+'?phong='+r.code)
   }
   offset.current=r.now-Date.now();time(r.now);set(r);warn('')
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
  async function poll(){await request.current('sync');if(!stop)t=setTimeout(poll,gameRef.current?.phase==='play'?115:800)}
  t=setTimeout(poll,800)
  return ()=>{stop=true;clearTimeout(t)}
 },[s?.code])
 function local(){
  const seats=mode===1?[0,size===4&&coop?2:1]:[0]
  const names=Array.from({length:size},(_,i)=>seats.includes(i)?'Người '+(seats.indexOf(i)+1):['An','Minh','Vy','Hải'][i]+' (máy)')
  const bots=names.flatMap((_,i)=>seats.includes(i)?[]:[i])
  const t=Date.now()
  time(t);pause(false)
  set({names,seats,court,game:start(size,goal,level,bots,t,(g?.match||0)+1,mode===2,mode===2?1:sets,weather)})
 }
 const seats=s?.code?(s.me<0?[]:[s.me]):s?.seats||[]
 const playing=g?.phase==='play'
 function toggle(){
  if(!paused)pauseAt.current=Date.now()
  else{
   const dt=Date.now()-pauseAt.current
   g.at+=dt
   if(g.botTime)g.botTime+=dt
   time(Date.now())
  }
  pause(!paused)
 }
 useEffect(()=>{
  if(!playing||paused)return
  const onModal=e=>{if(e.detail?.open&&!s?.code){pauseAt.current=Date.now();pause(true)}}
  window.addEventListener('choivui:modal',onModal)
  let frame,last=0
  function draw(stamp){
   if(stamp-last>20){
    const game=gameRef.current,t=Date.now()+offset.current
    if(game&&!s.code)advance(game,t)
    time(t);last=stamp
   }
   frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw)
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('choivui:modal',onModal)}
 },[playing,paused,s?.code])
 useEffect(()=>{
  if(!playing||paused||now<g.at)return
  const key=g.match+'-'+g.serial
  if(lastShot.current!==key){lastShot.current=key;sound(2+g.kind)}
 },[g?.serial,now])
 function strike(index,kind){
  if(!playing||paused||busy||seats[index]!==g.receiver||!ready||kind===3&&g.energy[g.receiver]<100)return
  enable()
  const d={match:g.match,serial:g.serial,kind}
  if(s.code)send('move',d)
  else{
   const t=Date.now()
   advance(g,t);hit(g,seats[index],d,t);time(t)
  }
 }
 action.current=strike
 useEffect(()=>{
  if(!playing)return
  function press(e){
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
   buttons.forEach((keys,j)=>{
    const k=keys.indexOf(e.code)
    if(k>=0){e.preventDefault();action.current(j,k)}
   })
  }
  window.addEventListener('keydown',press)
  return ()=>window.removeEventListener('keydown',press)
 },[playing])
 if(!s&&!online)return <StartScreen path={path} start={()=>{enable();mode===3?lobby(true):local()}}>
 <Choices title="Chế độ" columns={2} options={['Đấu máy','Chung máy','Luyện tập','Online'].map((n,i)=>[i,n])} value={mode} onChange={choose}/>
 <Choices title="Đội hình" options={[[2,'Đánh đơn','1 × 1'],[4,'Đánh đôi','2 × 2']]} value={size} onChange={format}/>
 {mode===1&&size===4&&<Choices title="Hai người chơi" options={[[false,'Đối đầu'],[true,'Cùng đội']]} value={coop} onChange={pair}/>}
 {mode!==3&&(size===4||mode!==1)&&<Choices title="Độ khó của máy" options={['Dễ','Vừa','Khó'].map((v,i)=>[i,v])} value={level} onChange={difficulty}/>}
 {mode!==2?<Choices title="Điểm thắng · Cách biệt 2" options={[5,11,21].map(v=>[v,String(v)])} value={goal} onChange={target}/>:<p>Luyện trả cầu không giới hạn điểm.</p>}
 {mode!==2&&<Choices title="Số ván" options={[[1,'1 ván','Đánh nhanh'],[3,'3 ván','Thắng 2 ván trước']]} value={sets} onChange={series}/>}
 <Choices title="Sân thi đấu" options={courts.map((v,i)=>[i,v])} value={court} onChange={pick}/>
 <Choices title="Thời tiết" columns={2} options={[[0,'Trời quang','Cầu bay chuẩn'],[1,'Gió','Đổi hướng mỗi điểm'],[2,'Mưa','Cầu nhanh và thấp'],[3,'Tuyết','Cầu chậm và bổng']]} value={weather} onChange={blow}/>
 <p>Tự chạy và giao cầu. Chờ vạch vào vùng xanh rồi chọn cú đánh.</p>
 </StartScreen>
 const alert=error&&<p role="alert">{error}</p>
 if(!s)return <main className="birdGame"><h2>Cầu lông siêu cấp</h2><FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 const {me,host,names}=s
 async function leave(){
  if(playing&&seats.length&&!g.practice&&!await askUser('Rời trận cầu lông?'))return
  if(s.code&&me>=0)send('leave')
  else menu()
 }
 if(!g)return <main className="birdGame"><h2>Phòng {code}</h2>{alert}
 <Invite code={code} path={path} people={names.map((name,i)=>({name,tag:'Đội '+team[i%2]}))} host={host} me={me} size={s.size} busy={busy} change={host===me?v=>send('configure',v):undefined}
  rules={[['Thể thức',s.size,[[2,'Đánh đơn'],[4,'Đánh đôi']].filter(v=>v[0]>=names.length),'size'],['Điểm mỗi ván',s.goal,[5,11,21].map(v=>[v,v+' điểm']),'goal'],
   ['Số ván',s.sets,[[1,'1 ván'],[3,'Thắng 2 trong 3']],'sets'],['Sân',s.court,courts.map((v,i)=>[i,v]),'court'],['Thời tiết',s.weather||0,weathers.map((v,i)=>[i,v]),'weather']]}/>
 {host===me?<button className="primary" disabled={busy||names.length!==s.size} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
 <ModeButton onClick={leave}>Rời phòng</ModeButton></main>
 const u=progress(g,now),ready=u>=windowOf(g)&&u<1&&!paused
 return <main className="birdGame" onPointerDown={enable}>
 <div className="birdScore"><b>Xanh{g.sets>1&&` (${g.games[0]})`}　{g.points[0]}</b>
 <span>{g.practice?'Luyện tập':(g.sets>1?'Ván '+Math.min(g.sets,g.scores.length+(playing?1:0))+' · ':'')+g.goal+' điểm'} · {g.rally} lượt</span><b>{g.points[1]}　Cam{g.sets>1&&` (${g.games[1]})`}</b></div>
 {alert}
 {playing?<><Court {...{g,names,court:s.court,t:now}}/>
 <div className="birdMeter"><i style={{left:windowOf(g)*100+'%',background:'linear-gradient(to right,#19c698 '+(100*(.88-windowOf(g))/(1-windowOf(g)))+'%,#ff7359 0)'}}/><b style={{left:u*100+'%'}}/></div>
 <p>{paused?'Đã tạm dừng':!seats.length?'👁 Khán giả':seats.includes(g.receiver)?ready?'Đánh ngay! Vùng đỏ chỉ nên phông hoặc bỏ nhỏ.':'Chuẩn bị đỡ cầu · '+names[g.receiver]:'Chờ '+names[g.receiver]+' trả cầu'}</p>
 <div className="birdPads">{seats.map((seat,j)=><div key={seat}>
 <strong>{names[seat]} · {team[seat%2]} {seat>=2?'trước lưới':g.size===4?'cuối sân':''} · ⚡ {g.energy[seat]}%</strong>
 <div>{shots.map((v,k)=><button key={v} disabled={!ready||seat!==g.receiver||busy||k===3&&g.energy[seat]<100} onClick={()=>strike(j,k)}>
 {v}<small className="keys-only">{['ASDF','JKL;'][j][k]}</small></button>)}</div></div>)}</div>
 </>:<section className="birdResult">
 <h2>🏆 Đội {team[g.winner]} chiến thắng!</h2>
 {g.sets>1&&g.scores.length>0&&<p>Tỉ số các ván (Xanh – Cam): {g.scores.map(v=>v.join('–')).join(', ')}</p>}
 <p>{g.reason} · Pha cầu dài nhất {g.best} lượt</p>
 {names.map((v,i)=><p key={i}>{v} · {team[i%2]} · {g.hits[i]} cú đánh</p>)}
 {(!s.code||host===me)&&<button className="primary" onClick={()=>s.code?send('start'):local()}>Chơi lại</button>}
 </section>}
 <div className="birdTools">
 {playing&&!s.code&&<button onClick={toggle}>{paused?'▶ Tiếp tục':'Ⅱ Tạm dừng'}</button>}
 <ModeButton disabled={busy} onClick={leave}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 <SoundButton sound={{enabled:!muted,toggle:()=>mute(!muted)}}/>
 </div>
 </main>
}
