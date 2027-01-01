import React,{useRef,useEffect,useState} from 'react'
import ModeButton from '../../ModeButton'
import {post,errorText} from '../../site'
import {pace} from '../../pace'
import {askUser} from '../../ask'
import {finishGame} from '../../results'
import {holdSeat,joinAny,startCode} from '../../rooms'
import StartScreen,{Choices} from '../../StartScreen'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import win from '../memory/audio/win.mp3'
import miss from '../memory/audio/miss.mp3'
import {Stadium,Player,Ball} from './Cover'
import Weather from '../../Weather'
import {weathers} from '../../climate.mjs'
import {read,save} from '../../storage'
import {create,advance,shooter,made,showTime,pitches,heroes,rounds,windOf} from './rules.mjs'
import './football.css'

const files={flip,match,win,miss}
const left=['KeyA','KeyD','KeyW','KeyF'],right=['ArrowLeft','ArrowRight','ArrowUp','Space']
const empty=()=>[new Set(),new Set()]
function pad(set){
 return {dir:Number(set.has(1))-Number(set.has(0)),jump:set.has(2),kick:set.has(3)}
}
const sides=['trái','giữa','phải']
// Cảnh luân lưu nhìn thẳng vào khung thành: khung đầu trái là ô 0, giữa là ô 1, phải là ô 2.
function Penalty({g,seat,duo,names}){
 const s=g.pens,a=shooter(s),t=s.show?Math.min(1,(showTime-s.show)/.4):0
 const at=pick=>270+130*pick,ease=(from,to)=>from+(to-from)*t
 const good=s.show>0&&s.shots[a].at(-1)
 const keeper=ease(400,s.show?at(s.picks[1-a]):400)
 const ball={x:ease(400,s.show?at(s.picks[a]):400),y:ease(388,s.show&&!good?265:235),angle:t*9}
 return <svg viewBox="0 0 800 420" aria-label="Loạt sút luân lưu">
  <path d="M0 0H800V420H0Z" fill="#8fd4ff"/><path d="M0 322H800V420H0Z" fill="#52b95c"/>
  <path d="M190 322V130H610V322" fill="#ffffff55" stroke="#fff" strokeWidth="12" strokeLinejoin="round"/>
  <path d={Array.from({length:13},(_,i)=>'M'+(222+i*30)+' 136V322').join('')+Array.from({length:6},(_,i)=>'M196 '+(160+i*28)+'H604').join('')} stroke="#ffffff88" strokeWidth="2"/>
  <g transform={'translate('+(keeper-400)+' -48)'}><Player p={{x:400,y:370,vx:0,vy:0,kick:0,cool:0,stride:0}} red={a===0}/></g>
  <Ball b={ball}/>
  {[0,1].map(i=><g key={i} transform={'translate('+(i?590:30)+' 34)'}>
   <text fontSize="22" fontWeight="800" fill="#202044">{i?'Đỏ':'Xanh'} {made(s,i)}</text>
   {Array.from({length:Math.max(5,s.shots[i].length)},(_,k)=><circle key={k} cx={10+k%8*24} cy={24+Math.floor(k/8)*22} r="9" stroke="#202044" strokeWidth="3" fill={s.shots[i][k]===undefined?'#fff':s.shots[i][k]?'#2fbf4a':'#e8455a'}/>)}
  </g>)}
  <text x="400" y={s.show?100:112} textAnchor="middle" fill="#ffe663" fontWeight="900" fontSize={s.show?46:28} stroke="#202044" strokeWidth="7" paintOrder="stroke">
   {s.show?good?'VÀO!':'CẢN ĐƯỢC!':(duo?(a?'Đỏ sút · Xanh bắt':'Xanh sút · Đỏ bắt'):seat===a?'Bạn sút':names[a]+' sút, bạn bắt')+' · '+Math.ceil(s.left)}
  </text>
 </svg>
}
export default function Football(){
 const [invite]=useState(()=>startCode('football'))
 const [page,set]=useState(invite?'enter':'menu'),[mode,choose]=useState('bot'),[skill,difficulty]=useState(2),[seconds,duration]=useState(60)
 const [pitch,ground]=useState(0),[hero,cast]=useState(()=>heroes[Number(read('football:hero'))]?Number(read('football:hero')):0),[rival,oppose]=useState(0),[round,advanceTo]=useState(0),[tie,settle]=useState('gold'),[weather,blow]=useState(0)
 const cup=mode==='cup'
 const [code,type]=useState(invite),[room,show]=useState(null),[busy,lock]=useState(false),[error,warn]=useState('')
 const sound=useGameSounds('football:sound',files),audio=useRef(sound)
 audio.current=sound
 const state=useRef(),held=useRef(empty()),taps=useRef(empty()),net=useRef(),remote=useRef([])
 const [,render]=useState(0)
 const g=state.current,online=!!room,seat=room?.seat??0
 const duo=g&&!online&&!g.bot
 const names=room?.names||(duo?['Đội xanh','Đội đỏ']:['Bạn','Máy'])
 function start(bot=0,next=0){
  advanceTo(next)
  if(cup){const [,level,foe,field]=rounds[next];state.current=create(60,level,field,[hero,foe],tie==='pens')}
  else state.current=create(seconds,bot,pitch,[hero,mode==='duo'?rival:bot?1+Math.floor(Math.random()*3):0],tie==='pens',weather)
  set('play')
 }
 function dress(i){cast(i);save('football:hero',String(i))}
 function menu(){
  state.current=null;show(null);warn('');set('menu');type('');holdSeat('football','')
  if(location.search)history.replaceState(null,'','/bong-da-dau-to')
 }
 async function request(op){
  if(busy)return
  lock(true);warn('')
  try{
   const data={code,seconds,pitch,hero,shootout:tie==='pens',weather}
   const r=op==='quick'?await joinAny('football',data):await post('football/'+op,data)
   if(op==='leave'){menu();return}
   holdSeat('football',r.code)
   show(r);type(r.code);duration(r.seconds)
   state.current=r.game;remote.current=r.keys
   history.replaceState(null,'','/bong-da-dau-to?phong='+r.code)
   set(!r.game?'wait':r.game.end?'end':'play')
  }catch(e){if(page==='enter')menu();warn(errorText(e))}
  finally{lock(false)}
 }
 useEffect(()=>{if(page==='enter')request('join')},[])
 function press(i,k,on){
  if(on){held.current[i].add(k);taps.current[i].add(k)}
  else held.current[i].delete(k)
 }
 useEffect(()=>{
  if(!online||busy||!['play','wait'].includes(page))return
  let timer,stopped=false
  async function poll(){
   const keys=pad(new Set([...held.current[seat],...taps.current[seat]]))
   taps.current[seat].clear()
   try{
    const r=await post('football/sync',{code,...keys})
    if(stopped)return
    warn(old=>old.startsWith('Đang kết nối')?'':old)
    if(r.game){
     remote.current=r.keys
     if(page==='wait'){show(r);state.current=r.game;set('play')}
     else net.current=r.game
     if(r.game.end){state.current=r.game;set('end');return}
    }
   }catch(e){
    if(stopped)return
    if([403,404].includes(e.status)){menu();warn(errorText(e));return}
    warn('Đang kết nối lại…')
   }
   if(stopped)return
   const now=()=>pad(new Set([...held.current[seat],...taps.current[seat]])),sent=JSON.stringify(keys)
   timer=page==='wait'?pace(poll,1000):pace(poll,90,200,()=>JSON.stringify(now())!==sent)
  }
  poll()
  return()=>{stopped=true;timer?.()}
 },[online,page,busy,code,seat])
 useEffect(()=>{
  if(page!=='play')return
  let frame,last=performance.now(),hits=g.hits,goals=g.score[0]+g.score[1],kicks=g.pens?g.pens.shots.flat().length:0
  function loop(now){
   const dt=Math.min(.09,Math.max(0,(now-last)/1000));last=now
   if(net.current){
    state.current=net.current;net.current=null
   }
   const game=state.current
   if(!game)return
   const inputs=held.current.map((s,i)=>online&&seat!==i?remote.current[i]||{}:pad(new Set([...s,...taps.current[i]])))
   if(!online)taps.current=empty()
   if(!online||!game.end)advance(game,inputs,dt)
   if(game.hits>hits)audio.current.play('flip')
   if(game.score[0]+game.score[1]>goals)audio.current.play('match')
   const taken=game.pens?.shots.flat().length||0
   if(taken>kicks)audio.current.play(game.pens.picks[0]!==game.pens.picks[1]?'match':'miss')
   kicks=taken;hits=game.hits;goals=game.score[0]+game.score[1]
   render(n=>n+1)
   if(!online&&game.end){if(game.bot&&(!cup||game.winner||round===2))finishGame('football',game.winner===0?1:-1);set('end');return}
   frame=requestAnimationFrame(loop)
  }
  function keys(e){
   if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return
   if(e.code==='Escape'&&!online)set('pause')
   const a=left.indexOf(e.code),b=right.indexOf(e.code)
   if(a<0&&b<0)return
   e.preventDefault()
   if(!e.repeat)press(duo?Number(b>=0):seat,Math.max(a,b),e.type==='keydown')
  }
  const release=()=>{held.current=empty();taps.current=empty()}
  const pause=()=>{release();if(!online&&!state.current?.end)set('pause')}
  const hide=()=>{if(document.hidden)pause()}
  const modal=e=>{if(e.detail?.open)pause()}
  window.addEventListener('keydown',keys);window.addEventListener('keyup',keys)
  window.addEventListener('blur',pause);document.addEventListener('visibilitychange',hide);window.addEventListener('choivui:modal',modal)
  frame=requestAnimationFrame(loop)
  return()=>{
   cancelAnimationFrame(frame);release();net.current=null
   window.removeEventListener('keydown',keys);window.removeEventListener('keyup',keys)
   window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hide);window.removeEventListener('choivui:modal',modal)
  }
 },[page,online,seat,duo,round])
 useEffect(()=>{if(page==='end')audio.current.play(duo||g.winner===seat?'win':'miss')},[page])
 const leave=<ModeButton disabled={busy} onClick={async()=>{if(page==='wait'||await askUser('Rời trận sẽ tính thua. Bạn vẫn rời?'))request('leave')}}>Rời phòng</ModeButton>
 const live=page==='play',status=error&&<span role="status">{error}</span>
 if(page==='enter')return <Entering/>
 if(page==='menu')return <StartScreen path="bong-da-dau-to" start={()=>{sound.prepare();warn('');if(mode==='online')set('online');else start(mode==='bot'?skill:0)}}>
   <Choices title="Chế độ" value={mode} onChange={choose} columns={2} options={[['bot','Đấu máy'],['cup','Cúp 3 vòng','Tứ kết tới chung kết'],['duo','Cùng máy','2 người'],['online','Online','1 đấu 1']]}/>
   {mode==='bot'&&<Choices title="Độ khó" value={skill} onChange={difficulty} options={[[1,'Dễ'],[2,'Vừa'],[3,'Khó']]}/>}
   {!cup&&<Choices title={mode==='online'?'Sân khi bạn mở phòng':'Sân'} value={pitch} onChange={ground} columns={2} options={pitches.map(([n,note],i)=>[i,n,note])}/>}
   {!cup&&<Choices title={mode==='online'?'Thời tiết khi bạn mở phòng':'Thời tiết'} value={weather} onChange={blow} columns={2} options={[[0,'Trời quang','Bóng bay chuẩn'],[1,'Gió','Bóng bị đẩy, gió đổi chiều'],[2,'Mưa','Sân trơn, bóng lướt'],[3,'Tuyết','Chạy chậm, bóng ì']]}/>}
   <Choices title={mode==='duo'?'Cầu thủ xanh':'Cầu thủ của bạn'} value={hero} onChange={dress} columns={2} options={heroes.map(([n,note,,,,icon],i)=>[i,(icon+' '+n).trim(),note])}/>
   {mode==='duo'&&<Choices title="Cầu thủ đỏ" value={rival} onChange={oppose} columns={2} options={heroes.map(([n,note,,,,icon],i)=>[i,(icon+' '+n).trim(),note])}/>}
   {!cup&&<Choices title={mode==='online'?'Thời gian khi bạn mở phòng':'Thời gian'} value={seconds} onChange={duration} options={[60,90,120].map(n=>[n,n+' giây'])}/>}
   <Choices title="Nếu hòa" value={tie} onChange={settle} columns={2} options={[['gold','Bàn thắng vàng','Ai ghi trước thắng'],['pens','Luân lưu','Mỗi bên 5 lượt']]}/>
   {status}
 </StartScreen>
 return <main className={'football '+(live?'footballLive':'')} onPointerDownCapture={()=>sound.prepare()}>
  <div className="fcBar">
   {live?<><b>{names[0]}{online&&!seat?' (bạn)':''}</b><strong>{g.score[0]} – {g.score[1]}</strong><b>{names[1]}{online&&seat?' (bạn)':''}</b><span>{cup?rounds[round][0]+' · ':''}{g.pens?'Luân lưu':g.extra?'Bàn vàng':Math.ceil(g.left)+'s'}</span></>:<h1>Bóng đá đầu to</h1>}
   <SoundButton sound={sound}/>
   {live&&online&&leave}
   {(live&&!online||page==='pause')&&<ModeButton onClick={async()=>{set('pause');if(await askUser('Bỏ trận đang đá?'))menu()}}>⚙ Đổi chế độ</ModeButton>}
   {live&&!online&&<button aria-label="Tạm dừng" onClick={()=>set('pause')}>Ⅱ</button>}
  </div>
  {page==='online'&&<FindRoom code={code} type={type} busy={busy} request={request} back={menu}>
   <small>Trận {seconds} giây, bắt đầu khi có người thứ hai. Rời trận hoặc mất kết nối quá 15 giây sẽ tính thua.</small>
  </FindRoom>}
  {page==='wait'&&<>
   <h2>Phòng chờ</h2><p>Trận bắt đầu ngay khi đối thủ vào.</p>
   <Invite code={code} path="bong-da-dau-to" people={room.names} me={seat} size={2}
    rules={[['Sân',pitches[room.pitch][0]],['Thời tiết',weathers[room.weather||0]],['Thời gian',room.seconds+' giây'],['Khi hòa',room.shootout?'Sút luân lưu':'Tính hòa']]}/>
   {leave}
  </>}
  {live&&<>
   {g.pens?<Penalty g={g} seat={seat} duo={duo} names={names}/>:<div className="layers">
   <svg viewBox="0 0 800 420" aria-hidden="true"><Stadium pitch={g.pitch}/></svg>
   <svg viewBox="0 0 800 420" aria-label="Sân bóng">
    {g.players.map((p,i)=><g key={i}><ellipse cx={p.x} cy="370" rx="39" ry="7" fill="#13264855"/><Player p={p} red={i===1}/>{heroes[g.heroes[i]][5]&&<text x={p.x} y={p.y-128} textAnchor="middle" fontSize="24">{heroes[g.heroes[i]][5]}</text>}</g>)}
    <ellipse cx={g.ball.x} cy="370" rx="16" ry="4" fill="#19284366"/>
    <Ball b={g.ball}/>
    <Weather kind={g.weather} w={800} h={420} right={windOf(g)>0}/>
    {g.weather===1&&<g transform="translate(400 34)"><g className="wxSign"><rect x="-72" y="-22" width="144" height="32" rx="16" fill="#202044cc"/><text textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">{Math.abs(windOf(g))<.2?'Lặng gió':windOf(g)>0?'Gió '+'→→→'.slice(0,Math.ceil(windOf(g)*3)):'←←←'.slice(0,Math.ceil(-windOf(g)*3))+' Gió'}</text></g></g>}
    {g.freeze>0&&<text x="400" y="180" textAnchor="middle" fill="#ffe663" fontWeight="900" fontSize="46" stroke="#202044" strokeWidth="7" paintOrder="stroke">{g.last!==null?'VÀO!':g.extra?'BÀN THẮNG VÀNG':Math.ceil(g.freeze)}</text>}
   </svg></div>}
   <div className="fcControls">{(duo?[0,1]:[seat]).map(i=><div key={i} className={i?'red':'blue'}>
    {(g.pens?[['Trái',0],['Giữa',2],['Phải',1]]:[['←',0],['→',1],['Nhảy',2],['Sút',3]]).map(([label,k])=><button key={k} aria-label={label+' '+(i?'đỏ':'xanh')}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);press(i,k,true)}}
      onPointerUp={()=>press(i,k,false)} onLostPointerCapture={()=>press(i,k,false)}
      onClick={e=>{if(!e.detail)taps.current[i].add(k)}}>{label}</button>)}
   </div>)}</div>
   <small>{g.pens?(g.pens.show?'Lượt tiếp theo sắp bắt đầu':duo?[0,1].map(i=>(i?'Đỏ':'Xanh')+(g.pens.picks[i]===null?' đang chọn':' đã chọn')).join(' · '):g.pens.picks[seat]===null?'Chọn trái, giữa hoặc phải. Thủ môn đoán trùng hướng là cản được.':'Bạn chọn '+sides[g.pens.picks[seat]]+', chờ đối thủ…'):duo?<span className="keys-only">Xanh · A D W F　|　Đỏ · ← → ↑ Space</span>:<span className="keys-only">← → di chuyển · ↑ nhảy · Space sút</span>}</small>
  </>}
  {page==='pause'&&<><h2>Tạm dừng · {g.score.join(' – ')}</h2><button className="primary" onClick={()=>set('play')}>Tiếp tục</button></>}
  {page==='end'&&<>
   <h2>{cup&&g.winner===0&&round===2?'🏆 Bạn vô địch!':cup&&g.winner?'Dừng bước ở '+rounds[round][0].toLowerCase():names[g.winner]+' thắng!'}</h2>
   <b>{g.score.join(' – ')} {g.forfeit?'· Đối thủ rời trận':g.pens?'· Luân lưu '+made(g.pens,0)+' – '+made(g.pens,1):g.extra?'· Bàn thắng vàng':''}</b>
   {!online&&(cup&&g.winner===0&&round<2?<button className="primary" onClick={()=>start(0,round+1)}>Vào {rounds[round+1][0].toLowerCase()} · {pitches[rounds[round+1][3]][0]}</button>:<button className="primary" onClick={()=>start(cup?0:g.bot)}>{cup?'Đá cúp mới':'Chơi lại'}</button>)}
   {online&&<button className="primary" disabled={busy} onClick={()=>request('again')}>Đá lại cùng phòng</button>}
   <ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>
  </>}
  {status}
 </main>
}
