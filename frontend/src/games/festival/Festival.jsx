import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {games,lengths,start,advance,input,view,ranking,duration,needle,predict,rapid} from './rules.mjs'
import './festival.css'

const soundFiles={flip,match,miss,win}

const path='dai-hoi-mini-game'
const keys=['Digit1','Digit2','Digit3','Digit4','KeyJ','KeyK','KeyL','Semicolon']
function Settings({values,change}){
 return <>
 <Choices title="Thể thức" options={lengths.map((n,i)=>[i,['Chớp nhoáng','Tiêu chuẩn','Toàn năng'][i],n+' vòng'])} value={values.mode} onChange={mode=>change({mode})}/>
 <Choices title="Số người tối thiểu · Máy bù chỗ trống" value={values.size} options={[2,4,8,16,30].map(n=>[n,String(n)])} onChange={size=>change({size})}/>
 </>
}
function Board({s}){
 const last=s.history.at(-1)
 const ranks=ranking(s.totals)
 return <div className="festBoard">
 <h2>{s.phase==='end'?'Bảng tổng kết':'Xếp hạng sau vòng '+(s.round+1)}</h2>
 <div className="festTable">
 <div><b>Hạng</b><b>Đấu thủ</b><b>Vừa chơi</b><b>Cộng</b><b>Tổng</b></div>
 {ranks.map(({rank,i})=><div className={i===s.me||s.second&&i===1?'mine':''} key={i}><b>{['🥇','🥈','🥉'][rank-1]||rank}</b>
 <span>{s.names[i]}</span><span>{last.scores[i]}</span><span>+{last.points[i]}</span><b>{s.totals[i]}</b></div>)}
 </div>
 {s.phase==='end'&&<details><summary>Điểm từng vòng</summary>{s.history.map((round,i)=><article key={i}><h3>{games[s.order[i]][0]} {games[s.order[i]][1]}</h3>
 {ranking(round.scores).map(({i:j,rank})=><p key={j}>{rank}. {s.names[j]} · {round.scores[j]} điểm → +{round.points[j]}</p>)}</article>)}</details>}
 </div>
}
function Challenge({v,label,second,now,hit}){
 const {q,score,pos,count,last,delta}=v
 const game=v.order[v.round],show=game===3&&now<q.show
 const hot=game===7&&now>=q.green
 return <section className="festChallenge">
 <header><b>{label}</b><span>{last&&delta!==null&&now-last<440?(delta>0?'+'+delta:'Trượt'):'Điểm'} <b>{score}</b></span></header>
 <div className={'festPrompt game'+game}>
 {game===0&&<span>🔨</span>}
 {game===2&&<div className="festRun"><span style={{left:Math.min(90,score%40*2.25)+'%'}}>🏃</span>🏁</div>}
 {game===3&&(show?<span>{v.seq?.map(k=>q.options[k]).join(' ')}</span>:<span>{'●'.repeat(pos)}{'○'.repeat(count-pos)}</span>)}
 {game===4&&<div className="festTrack"><span style={{left:(q.center-14)+'%'}}/><i style={{left:needle(now,q.at)+'%'}}/></div>}
 {game===7&&<div className={'festLight '+(hot?'go':'')}>{hot?'🟢 BẤM NGAY':'🔴 CHỜ'}</div>}
 {q.text&&<b>{q.text}</b>}
 {q.icons&&<div className="festFruits">{q.icons.map((icon,i)=><span key={i}>{icon}</span>)}</div>}
 </div>
 <div className={'festButtons count'+q.options.length}>
 {q.options.map((option,i)=><button key={i} disabled={show||now>=v.until} className={q.lit===i?'lit':''}
 onClick={()=>hit(second?1:0,i)}><small>{(second?'JKL;':'1234')[i]}</small>{option}</button>)}
 </div>
 </section>
}
export default function Festival(){
 const sound=useGameSounds('festival:sound',soundFiles)
 const [code,room]=useState(()=>startCode('festival'))
 const [page,go]=useState(code?'enter':'menu'),[kind,choose]=useState('solo')
 const [config,setup]=useState({mode:1,size:4})
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false),[now,time]=useState(Date.now()),[paused,setPaused]=useState(false)
 const local=useRef(null),state=useRef(null),offset=useRef(0),seq=useRef(0),pending=useRef(false),request=useRef(),press=useRef(),pauseAt=useRef(0)
 const server=useRef(null),queue=useRef([]),best=useRef(Infinity),audio=useRef(sound)
 audio.current=sound
 function menu(){
  seq.current++;local.current=null;state.current=null;server.current=null;queue.current=[];set(null);setPaused(false);go('menu');wait(false);pending.current=false
  holdSeat('festival','');room('');warn('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 function togglePause(){
  const g=local.current
  if(!g||g.phase!=='play')return
  if(!paused){pauseAt.current=Date.now();setPaused(true)}
  else{
   const dt=Date.now()-pauseAt.current
   g.begin+=dt;g.until+=dt
   for(const p of g.players){
    if(p.last)p.last+=dt
    if(p.next)p.next+=dt
    if(p.q){p.q.at+=dt;if(p.q.show)p.q.show+=dt;if(p.q.green)p.q.green+=dt}
   }
   setPaused(false);refresh()
  }
 }
 function update(g){state.current=g;set(g);time(Date.now()+offset.current)}
 function refresh(){
  const g=local.current,t=Date.now()
  advance(g,t)
  update({...view(g,0,t),names:g.names,me:0,host:0,second:g.pair?view(g,1,t):null})
 }
 function solo(){
  sound.prepare();setPaused(false)
  const ids=Array.from({length:config.size},(_,i)=>i),pair=kind==='pair'
  const bots=ids.slice(pair?2:1)
  offset.current=0
  local.current={...start(ids.length,config.mode,bots,Date.now()),pair,names:ids.map(i=>bots.includes(i)?'Máy '+(i+1):'Người '+(i+1))}
  refresh()
 }
 async function send(op,patch={}){
  if(pending.current&&op!=='leave')return
  const g=server.current,id=++seq.current,sent=Date.now()
  if(op!=='sync'){pending.current=true;if(op!=='answer')wait(true)}
  try{
   const data={code,mode:g?.mode??config.mode,size:g?.size??config.size,match:g?.match,round:g?.round,serial:g?.serial,...patch}
   const r=op==='quick'?await joinAny('festival',data):await post('festival/'+op,data)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!g){room(r.code);holdSeat('festival',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   // Lệch giờ với máy chủ: tin lần đo có đường truyền nhanh, tính cả thời gian đi và về.
   const trip=Date.now()-sent
   if(trip<=best.current+30){best.current=Math.min(best.current,trip);offset.current=r.now-(sent+Date.now())/2}
   accept(r);warn('')
  }catch(e){
   if(id!==seq.current)return
   if(!g||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(id===seq.current){pending.current=false;wait(false);flush()}}
 }
 // Giữ lại những lần bấm chưa kịp gửi khi có trạng thái mới từ máy chủ.
 function accept(r){
  const old=server.current
  server.current=r
  if(old?.round!==r.round||old?.match!==r.match)queue.current=[]
  let v=r
  queue.current=queue.current.filter(m=>{const n=predict(v,m.key,m.at);if(n)v=n;return n})
  update(v)
 }
 function flush(){
  if(pending.current||!queue.current.length||!server.current)return
  send('answer',{moves:queue.current.splice(0,20)})
 }
 request.current=send
 function hit(seat,key){
  if(paused)return
  const g=state.current,t=Date.now()+offset.current
  if(!g||g.phase!=='play'||t<g.begin||t>=g.until||seat&&!g.second)return
  if(g.code){
   const quick=rapid(g),v=quick?predict(g,key,t):g
   if(!v||!quick&&(pending.current||t<g.last+80))return
   queue.current.push({key,at:t})
   if(quick){
    if(v.delta!==null)audio.current.play(v.delta>0?'match':'miss')
    else audio.current.play('flip')
    update(v)
   }
   return flush()
  }
  const v=seat?g.second:g,prev=v.score
  if(input(local.current,seat,{key,round:g.round,match:g.match,serial:v.serial},t)){
   const cur=local.current.players[seat]
   audio.current.play(cur.score>prev?'match':cur.delta<0?'miss':'flip')
  }
  refresh()
 }
 press.current=hit
 const pauseRef=useRef();pauseRef.current=togglePause
 const prevMeta=useRef({phase:null,round:-1,serial:-1})
 useEffect(()=>{
  if(!s)return
  const prev=prevMeta.current
  if(s.phase==='end'&&prev.phase!=='end'){
   audio.current.play(s.winners?.includes(s.me)?'win':'miss')
  }else if(s.phase==='play'&&s.round!==prev.round){
   audio.current.play('flip')
  }else if(s.code&&s.phase==='play'&&s.serial!==prev.serial&&prev.serial>=0&&!rapid(s)){
   audio.current.play(s.delta>0?'match':'miss')
  }
  prevMeta.current={phase:s.phase,round:s.round,serial:s.serial}
 },[s?.phase,s?.round,s?.serial])
 useEffect(()=>{if(page==='enter'&&!state.current)send('join')},[page])
 useEffect(()=>{
  if(!s)return
  function handle(e){
   if(e.repeat||e.target.closest('input,dialog,textarea')||document.querySelector('dialog[open]'))return
   if(!s.code&&s.phase==='play'&&(e.code==='KeyP'||e.key==='Escape')){e.preventDefault();pauseRef.current();return}
   if(paused)return
   const g=state.current
   if((e.code==='Space'||e.key==='Enter')&&g?.phase==='play'&&g.q?.options?.length===1){
    e.preventDefault();press.current(0,0);return
   }
   const i=keys.indexOf(e.code)
   if(i<0)return
   press.current(i>=4?1:0,i%4)
  }
  window.addEventListener('keydown',handle)
  const onModal=e=>{if(e.detail?.open&&!s.code&&s.phase==='play'&&!paused)pauseRef.current()}
  window.addEventListener('choivui:modal',onModal)
  let stop=false,t
  async function poll(){
   await request.current('sync')
   if(!stop){
    const g=state.current
    const left=g?.until-Date.now()-offset.current
    t=setTimeout(poll,g?.phase==='lobby'||g?.phase==='end'?1100:Math.max(90,Math.min(850,left+30)))
   }
  }
  if(s.code)t=setTimeout(poll,350)
  const timer=!paused&&['play','break'].includes(s.phase)&&setInterval(()=>{
   if(local.current)refresh()
   else time(Date.now()+offset.current)
  },s.order?.[s.round]===4?25:65)
  return ()=>{window.removeEventListener('keydown',handle);window.removeEventListener('choivui:modal',onModal);clearInterval(timer);stop=true;clearTimeout(t)}
 },[s?.code,s?.phase,s?.round,paused])
 useEffect(()=>{if(s)window.scrollTo(0,0)},[s?.phase])
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="festGame"><h2>Đại hội mini game</h2>
 <FindRoom code={code} type={room} busy={busy} request={send} back={menu}>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 if(!s)return <StartScreen path={path} start={()=>kind==='online'?go('online'):solo()}>
 <Choices title="Cách chơi" value={kind} onChange={choose} options={[['solo','Đấu máy'],['pair','Chung máy','2 người'],['online','Online','2–30 người']]}/>
 <Settings values={config} change={v=>setup({...config,...v})}/>
 <details className="festRules"><summary>8 trò thi đấu</summary>{games.map(([icon,title,rule])=><p key={title}><b>{icon} {title}</b> · {rule}</p>)}</details>
 </StartScreen>
 const {phase,names,host,me,order,round}=s
 const current=order&&games[order[round]],left=Math.max(0,s.until-now)
 return <main className="festGame">
 {error&&<p role="alert">{error}</p>}
 {phase==='lobby'?<>
 <h2>Phòng {s.code}</h2>
 <Invite code={s.code} path={path} people={names} host={host} me={me} size={30} busy={busy} change={host===me?v=>send('configure',v):undefined}
  rules={[['Thể thức',s.mode,lengths.map((n,i)=>[i,['Chớp nhoáng','Tiêu chuẩn','Toàn năng'][i]+' · '+n+' vòng']),'mode'],['Người tối thiểu',s.size,[2,4,8,16,30].map(n=>[n,n+' người']),'size']]} note="Thiếu người thì máy bù chỗ trống."/>
 {host===me?
 <button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>Khai mạc</button>:<p>Đợi chủ phòng khai mạc</p>}
 </>:<>
 <div className="festHead"><b>{phase==='end'?'🏆 Chung cuộc':'Vòng '+(round+1)+'/'+order.length}</b>
 <div>{order.map((k,j)=><span className={j===round?'active':''} key={k}>{games[k][0]}</span>)}</div><div style={{display:'flex',gap:6,alignItems:'center'}}><b>👥 {names.length}</b>{!s.code&&phase==='play'&&<button className="festPauseBtn" aria-label={paused?'Tiếp tục':'Tạm dừng'} onClick={togglePause}>{paused?'▶':'Ⅱ'}</button>}<SoundButton sound={sound}/></div></div>
 {phase==='play'?<div className={'festArena'+(s.second&&now>=s.begin?' duoPlay':'')}>
 <div className="festClock"><i style={{width:Math.min(100,left*100/duration)+'%'}}/></div>
 <h2>{current[0]} {current[1]} · {Math.min(14,Math.ceil(left/1000))}s</h2><p>{current[2]}{s.q?.options?.length===1?<span className="keys-only"> (Bấm Space/Enter hoặc 1)</span>:''}</p>
 {paused?<div className="festPaused"><h3>Đang tạm dừng</h3><button className="primary" onClick={togglePause}>▶ Tiếp tục</button></div>:
 now<s.begin?<div className="festCountdown">{Math.ceil((s.begin-now)/1000)}</div>:
 <div className={s.second?'festDuo':''}>
 <Challenge v={s} label={names[me]} second={false} {...{now,hit}}/>
 {s.second&&<Challenge v={s.second} label={names[1]} second {...{now,hit}}/>}
 </div>}
 </div>:<>
 {phase==='break'?<div className="festNext">Tiếp theo · {games[order[round+1]][0]} {games[order[round+1]][1]} · {Math.ceil(left/1000)}s</div>:<>
 <div className="festCrown">🏆 <b>{s.winners.length?s.winners.map(i=>names[i]).join(' & ')+' vô địch!':'Không có người ghi điểm'}</b></div>
 {host===me?<button className="primary" onClick={()=>s.code?send('start'):solo()}>Chơi lại</button>:<p>Chờ chủ phòng mở giải mới.</p>}
 </>}
 <Board s={s}/>
 </>}
 </>}
 <div><ModeButton onClick={async()=>{if(['lobby','end'].includes(phase)||await askUser('Rời đại hội?'))s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton></div>
 </main>
}
