import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import {read,save} from '../../storage'
import {finishGame} from '../../results'
import {Entering,FindRoom} from '../../RoomLobby'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import Invite from '../ship/Invite'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {modes,online,levels,groups,tiers,types,asks,staff,extras,events,stages,goalNames,PER,LOBBY,SLOTS,HEARTS,VIPS,
 start,act,advance,side,stars,built,event,goal,medals,lossesOf,canStay,bestRoom,season,seasons,roomPrice,upPrice,hirePrice,extraPrice} from './rules.mjs'
import {Guest,RoomArt} from './Art'
import './hotel.css'

const path='quan-ly-khach-san',files={flip,match,miss,win}
const themes=[['Đỏ cam',0],['Xanh biển',6],['Hoàng hôn',14],['Vàng kim',24]]
const badges=[
 ['Tiếp tân tập sự','Phục vụ 20 khách',p=>p.served>=20],['Bạn của mọi nhà','Phục vụ 200 khách',p=>p.served>=200],
 ['Tiếp đón ngôi sao','Phục vụ 10 khách VIP',p=>p.vip>=10],['Tòa nhà 20 phòng','Xây kín 20 phòng',p=>p.rooms>=SLOTS],
 ['Trụ vững 5 phút','Thắng chế độ Sinh tồn',p=>p.wins.includes(2)],['Biểu tượng 5 sao','Qua đủ 10 màn Khởi nghiệp',p=>p.medals.length>=10&&p.medals.every(Boolean)]
]
const fresh=()=>({medals:[],served:0,vip:0,rooms:0,wins:[],best:{},theme:0})
function parse(key,other){try{return JSON.parse(read(key))||other}catch{return other}}
const time=ticks=>{const s=Math.max(0,Math.ceil(ticks/PER));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
const row=n=>'★'.repeat(n)

function Rules({value,set}){
 const {mode,level,group}=value
 return <>
 {mode===5&&<Choices title="Đoàn khách" options={groups.map(([name,note],i)=>[i,name,note])} value={group} onChange={group=>set({group})}/>}
 {mode!==0&&mode!==6&&<Choices title="Độ khó" options={levels.map((x,i)=>[i,x])} value={level} onChange={level=>set({level})}/>}
 </>
}
function Room({r,i,t,open,upgrade,me,onTap}){
 if(!r)return null
 const {state,guest,job}=r,call=state==='stay'&&guest.call!=null,left=call?(guest.callEnd-t)/(guest.callEnd-guest.callAt):0
 const doing=job&&Math.max(0,Math.min(1,(t-job.start)/(job.end-job.start)))
 const status=state==='free'?(upgrade?'nâng hạng':'phòng trống'):state==='pay'?'chờ thu tiền':state==='dirty'?'cần dọn':call?'cần '+asks[guest.call][0]:types[guest.type][0]+' đang nghỉ'
 return <button className={'hotel-room is-'+state+(open?' can':'')+(upgrade?' can up':'')+(call&&!job?' calls':'')} onClick={onTap}
  aria-label={'Phòng '+(Math.floor(i/4)+1)+'0'+(i%4+1)+', '+tiers[r.tier][0]+', '+status}>
 <RoomArt tier={r.tier} state={state} type={guest?.type} mood={guest?.mood}/>
 <i className="hotel-tier">{row(r.tier)}</i>
 {!job&&call&&<b className={'hotel-bubble'+(left<.35?' late':'')}>{asks[guest.call][1]}<progress max="1" value={left}/></b>}
 {!job&&state==='pay'&&<b className="hotel-bubble coin">🪙<progress max="1" value={(guest.payEnd-t)/(8*PER)}/></b>}
 {!job&&state==='dirty'&&<b className="hotel-bubble">🧹</b>}
 {upgrade&&<b className="hotel-bubble">⬆ {upPrice(r)}</b>}
 {job&&<b className={'hotel-bubble work'+(job.by===me?' mine':'')}>{job.kind==='clean'?'🧹':asks[guest?.call]?.[1]}<progress max="1" value={doing}/></b>}
 {r.paid&&t-r.paid[1]<6&&<em key={r.paid[1]}>+{r.paid[0]}</em>}
 </button>
}
export default function Hotel({player}){
 const mine='hotel:'+player.type+':'+player.name,sound=useGameSounds('hotel:sound',files),audio=useRef(sound);audio.current=sound
 const [code,room]=useState(()=>startCode('hotel')),[page,go]=useState(code?'enter':'menu')
 const [profile,setProfile]=useState(()=>({...fresh(),...parse(mine,{})}))
 const [saved,setSaved]=useState(()=>parse(mine+':free',null))
 const unlocked=Math.min(stages.length-1,profile.medals.filter(Boolean).length)
 const [config,setConfig]=useState({mode:0,level:1,group:0,stage:unlocked,help:0,kind:'solo',resume:true,season:-1})
 const [s,show]=useState(null),live=useRef(null),offset=useRef(0),outbox=useRef([]),flying=useRef(false),seq=useRef(0),asking=useRef(false),heard=useRef(null),last=useRef(0)
 const [busy,wait]=useState(false),[error,warn]=useState(''),[pick,choose]=useState(null),[panel,setPanel]=useState(false),[upgrade,setUpgrade]=useState(false),[paused,setPaused]=useState(false)
 const [toast,say]=useState('')
 const pausedRef=useRef(false);pausedRef.current=paused
 const clock=()=>Date.now()+offset.current
 const patch=p=>setConfig(c=>({...c,...p}))
 function keepProfile(p){setProfile(p);save(mine,JSON.stringify(p))}
 function keepFree(g){setSaved(g);save(mine+':free',JSON.stringify(g))}
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>say(''),1900);return()=>clearTimeout(t)},[toast])

 function put(next){live.current=next;show({...next})}
 function reset(){choose(null);setPanel(false);setUpgrade(false);setPaused(false);say('');outbox.current=[];heard.current=null}
 function menu(){
  const now=live.current
  if(now&&!now.code&&now.game.mode===6)keepFree(structuredClone(now.game))
  seq.current++;live.current=null;show(null);flying.current=false;wait(false);reset();go('menu')
  holdSeat('hotel','');room('');warn('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 // Chơi trên máy
 function local(patched={}){
  const c={...config,...patched},{mode,level,stage,group,help}=c
  const players=mode===2||mode===5?1+help:mode===3||mode===4?4:1
  let game
  if(mode===6&&c.resume&&saved){game=structuredClone(saved);game.begin=game.at=Date.now()+1500}
  else game=start({mode,level:mode===0||mode===6?1:level,stage,group,season:mode===0||mode===6||c.season<0?undefined:c.season,players,bots:Array.from({length:players-1},(_,i)=>i+1),now:Date.now(),seed:1+Math.floor(Math.random()*2**30)})
  sound.prepare();offset.current=0;reset();last.current=0
  setConfig({...c,resume:true})
  put({game,phase:'play',mode,level,group,me:0,host:0,code:'',names:game.seats.map((_,i)=>i?'Máy '+i:player.name),bots:game.seats.map((_,i)=>i>0)})
 }
 function finish(g){
  const won=g.winner===0,h=g.hotels[0],p={...profile,medals:[...profile.medals],best:{...profile.best}}
  p.served+=h.served;p.vip+=h.vip;p.rooms=Math.max(p.rooms,built(h))
  const first=g.mode===0&&won&&!p.medals[g.stage]
  if(g.mode===0){if(won)p.medals[g.stage]=Math.max(p.medals[g.stage]||0,medals(g))}
  else{
   const key=g.mode+'-'+g.level,score=g.mode===2?g.tick:g.mode===4?h.vip:g.mode===5?(won?g.limit-g.tick:0):h.earned
   p.best[key]=Math.max(p.best[key]||0,score)
  }
  if(won&&!p.wins.includes(g.mode))p.wins=[...p.wins,g.mode]
  keepProfile(p)
  if(g.mode>0||first)finishGame('hotel',won?1:g.winner===-1?0:-1)
 }
 // Âm thanh và tiền bay lên khi khách sạn của mình thay đổi
 function listen(){
  const now=live.current,g=now.game,h=g.hotels[side(g,now.me)],was=heard.current
  heard.current=[g.match,h.served,lossesOf(h),now.phase]
  if(!was||was[0]!==g.match)return
  if(now.phase==='end'&&was[3]!=='end')audio.current.play(g.winner===side(g,now.me)?'win':'miss')
  else if(lossesOf(h)>was[2])audio.current.play('miss')
  else if(h.served>was[1])audio.current.play('match')
 }
 useEffect(()=>{
  if(!s||s.phase!=='play')return
  let shown=-1
  const timer=setInterval(()=>{
   const now=live.current,g=now?.game
   if(!g||now.phase!=='play')return
   // Đang đọc hướng dẫn, tạm dừng hoặc trả lời câu hỏi thì ván chơi riêng đứng yên.
   if(!now.code&&(pausedRef.current||asking.current||document.querySelector('dialog[open]')))return
   const t=clock()
   // Rời trang một lúc thì ván chơi riêng tạm dừng, không tính bù.
   if(!now.code&&t-g.at>1500)g.at=t-250
   const moved=advance(g,t),count=Math.ceil((g.begin-t)/1000)
   if(!moved&&count===shown)return
   shown=count
   if(!now.code){
    now.phase=g.phase
    if(g.phase==='end')finish(g)
    else if(g.mode===6&&g.tick-last.current>=PER*5){last.current=g.tick;save(mine+':free',JSON.stringify(g))}
   }
   listen();show({...now})
  },100)
  return()=>clearInterval(timer)
 },[s?.phase,s?.game?.match,s?.game?.begin])

 // Phòng online
 async function request(op,data={}){
  const now=live.current
  if(flying.current&&op==='sync')return
  if(op!=='sync')wait(true)
  const id=++seq.current,acts=op==='sync'?outbox.current.splice(0,12):[]
  flying.current=true
  try{
   const body={code:code||now?.code,mode:now?.mode??config.mode,level:now?.level??config.level,group:now?.group??config.group,season:now?.season??config.season,match:now?.game?.match,acts,...data}
   const r=op==='quick'?await joinAny('hotel',body):await post('hotel/'+op,body)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!now){sound.prepare();room(r.code);holdSeat('hotel',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   offset.current=r.now-Date.now()
   if(r.game&&r.game.match!==now?.game?.match)reset()
   // Lệnh vừa bấm trong lúc chờ mạng vẫn hiện ngay trên trạng thái mới.
   if(r.phase==='play')for(const d of outbox.current)act(r.game,r.me,d)
   put(r);if(r.game)listen()
   if(r.note)say(r.note)
   warn('')
  }catch(e){
   if(id!==seq.current)return
   if(!now||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(id===seq.current){flying.current=false;wait(false)}}
 }
 const ask=useRef();ask.current=request
 useEffect(()=>{if(page==='enter'&&!live.current)request('join')},[page])
 useEffect(()=>{
  if(!s?.code)return
  let stop=false,t
  async function poll(){
   await ask.current('sync')
   if(!stop)t=setTimeout(poll,outbox.current.length?30:document.hidden?3000:s.phase==='play'?700:1200)
  }
  t=setTimeout(poll,400)
  return()=>{stop=true;clearTimeout(t)}
 },[s?.code,s?.phase])

 function command(d,quiet){
  const now=live.current
  if(!now||now.phase!=='play'||clock()<now.game.begin)return false
  const said=act(now.game,now.me,d)
  if(said){say(said);if(!quiet)sound.play('miss');return false}
  if(d.op!=='work'||now.game.hotels[side(now.game,now.me)].rooms[d.room].state!=='dirty')sound.play('flip')
  if(now.code){outbox.current.push(d);if(outbox.current.length===1)ask.current('sync')}
  listen();show({...now})
  return true
 }
 async function leave(){
  const now=live.current,playing=now.phase==='play'
  if(playing&&(now.code||now.game.mode!==6)){
   asking.current=true
   const yes=await askUser(now.code?'Rời phòng đang chơi? Máy sẽ chơi thay bạn.':'Bỏ ván đang chơi?')
   asking.current=false
   if(!yes)return
  }
  if(live.current?.code)request('leave');else menu()
 }
 async function restartSolo(){
  const now=live.current
  if(!now||now.code)return
  asking.current=true
  const ok=await askUser('Chơi lại màn này từ đầu?')
  asking.current=false
  if(ok)local({resume:false})
 }
 const keyHandlers=useRef()
 keyHandlers.current={restartSolo}
 useEffect(()=>{
  if(!s||s.phase!=='play')return
  const onKey=e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,dialog')||document.querySelector('dialog[open]'))return
   const now=live.current,g=now?.game
   if(!g)return
   if(!now.code&&(e.code==='KeyP'||e.key==='Escape')){e.preventDefault();setPaused(p=>!p);return}
   if(pausedRef.current)return
   if(!now.code&&e.code==='KeyR'){e.preventDefault();keyHandlers.current.restartSolo();return}
   if(e.code==='KeyU'){e.preventDefault();setUpgrade(u=>!u);choose(null);return}
   const idx=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6'].indexOf(e.code)
   if(idx>=0){
    const q=g.hotels[side(g,now.me)].queue[idx]
    if(q){e.preventDefault();setUpgrade(false);choose(prev=>prev===q.id?null:q.id);sound.play('flip')}
   }
  }
  window.addEventListener('keydown',onKey)
  const onModal=e=>{if(e.detail?.open&&!live.current?.code)setPaused(true)}
  window.addEventListener('choivui:modal',onModal)
  return()=>{window.removeEventListener('keydown',onKey);window.removeEventListener('choivui:modal',onModal)}
 },[s?.phase,s?.code])
 async function begin(){
  if(config.kind==='online'&&online.includes(config.mode))return go('online')
  if(config.mode===6&&saved&&!config.resume&&!await askUser('Bỏ khách sạn đang lưu để xây lại từ đầu?'))return
  local()
 }

 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="hotel-game"><h2>{modes[config.mode][0]} online</h2><p>{modes[config.mode][2]}.</p>
  <FindRoom code={code} type={room} busy={busy} request={request} back={menu}>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 const total=profile.medals.reduce((a,b)=>a+(b||0),0)
 if(!s){
  const {mode,kind,level}=config,both=online.includes(mode),best=profile.best[mode+'-'+level]
  return <StartScreen path={path} start={begin}>
  <Choices title="Chế độ" columns={2} options={modes.map(([name,note],i)=>[i,name,note])} value={mode} onChange={mode=>patch({mode})}/>
  {both&&<Choices title="Cách chơi" options={[['solo','Chơi riêng'],['online','Online · 2–4 người']]} value={kind} onChange={kind=>patch({kind})}/>}
  {mode===0&&<><Choices title={'Màn · '+total+'/30 ★'} columns={5} options={stages.slice(0,unlocked+1).map((_,i)=>[i,i+1,row(profile.medals[i]||0)||'mới'])} value={config.stage} onChange={stage=>patch({stage})}/>
  <p>{stages[config.stage][0]}: đạt {stages[config.stage][4][1]} {goalNames[stages[config.stage][4][0]]} trong {time(stages[config.stage][1]*PER)}.</p></>}
  {!(both&&kind==='online')&&<>
  <Rules value={config} set={patch}/>
  {(mode===2||mode===5)&&<Choices title="Đồng đội máy" options={[0,1,2,3].map(n=>[n,n?n+' máy':'Không'])} value={config.help} onChange={help=>patch({help})}/>}
  {mode>0&&mode<6&&<Choices title="Mùa" columns={5} options={[[-1,'Thường'],...seasons.map((v,i)=>[i,v[0]+' '+v[1][4].toUpperCase()+v[1].slice(5)])]} value={config.season} onChange={season=>patch({season})}/>}
  {mode>0&&mode<6&&config.season>=0&&<p>{seasons[config.season][2]}. Có thêm khách đặc biệt.</p>}
  {mode===6&&saved&&<Choices title={'Đã lưu · '+built(saved.hotels[0])+' phòng · '+stars(saved.hotels[0])+' sao'} options={[[true,'Chơi tiếp'],[false,'Ván mới']]} value={config.resume} onChange={resume=>patch({resume})}/>}
  {!!best&&<p>Kỷ lục: {mode===2?time(best):mode===4?best+' khách VIP':mode===5?'xong sớm '+time(best):best+' xu'}</p>}
  </>}
  {total>=themes[1][1]&&<Choices title="Màu khách sạn" columns={2} options={themes.flatMap(([name,need],i)=>total>=need?[[i,name]]:[])} value={profile.theme} onChange={theme=>keepProfile({...profile,theme})}/>}
  <details className="hotel-badges"><summary>🏅 Thành tích · {badges.filter(b=>b[2](profile)).length}/{badges.length}</summary>
  {badges.map(([name,note,test])=><p key={name}>{test(profile)?'🏅':'🔒'} <b>{name}</b> · {note}</p>)}
  {themes.filter(x=>x[1]>total).map(([name,need])=><p key={name}>🎨 Màu <b>{name}</b> mở khi có {need} ★ Khởi nghiệp</p>)}</details>
  {error&&<p role="alert">{error}</p>}
  </StartScreen>
 }
 const {game:g,phase,me,names,host,mode}=s,leaveButton=<ModeButton onClick={leave}>{s.code?'Rời phòng':g?.mode===6?'⚙ Lưu và thoát':'⚙ Đổi chế độ'}</ModeButton>
 if(phase==='lobby')return <main className="hotel-game">
  <h2>Phòng {s.code}</h2>
  {error&&<p role="alert">{error}</p>}
  <Invite code={s.code} path={path} people={names.map((name,i)=>({name,tag:mode===3&&(i%2?'Đội đỏ':'Đội xanh')}))} host={host} me={me} size={4} busy={busy} change={host===me?v=>request('configure',v):undefined}
   rules={[['Chế độ',mode,online.map(i=>[i,modes[i][0]]),'mode'],mode===5&&['Đoàn khách',s.group,groups.map((v,i)=>[i,v[0]]),'group'],['Mùa',s.season,[[-1,'Thường'],...seasons.map((v,i)=>[i,v[0]+' '+v[1]])],'season'],['Độ khó',s.level,levels.map((v,i)=>[i,v]),'level']]}
   note={modes[mode][2]+'.'+(s.season<0?'':' '+seasons[s.season][1]+': '+seasons[s.season][2]+'.')+(mode===3||mode===4?' Máy lấp chỗ còn trống.':'')}/>
  {host===me?<button className="primary" disabled={busy||names.length<2} onClick={()=>request('start')}>{names.length<2?'Chờ thêm người chơi':'▶ Bắt đầu'}</button>:<p>Chờ chủ phòng bắt đầu.</p>}
  {leaveButton}
 </main>

 const own=side(g,me),h=g.hotels[own],t=g.tick,ev=event(g),aim=goal(g,h),wait3=Math.ceil((g.begin-clock())/1000)
 const chosen=h.queue.find(q=>q.id===pick),count=built(h),next=h.rooms.indexOf(null)
 const floors=Math.max(1,Math.ceil(Math.min(SLOTS,count+1)/4)),playing=phase==='play'
 const queued=h.rooms.filter(r=>r?.job?.by===me).length
 const teams=mode===3?['Đội xanh','Đội đỏ']:mode===1?[player.name,'Khách sạn đối thủ']:names
 function tap(i){
  const r=h.rooms[i]
  if(upgrade){command({op:'up',room:i});return}
  if(r.state==='free'){
   const guest=chosen||h.queue.find(q=>bestRoom(h,q.want)>=0&&canStay(q,r))
   if(!guest)return say(h.queue.length?'Khách ở sảnh cần phòng hạng cao hơn.':'Sảnh chưa có khách.')
   if(command({op:'check',guest:guest.id,room:i}))choose(null)
  }else command({op:'work',room:i})
 }
 const won=g.winner===own,solo=!s.code
 const title=g.winner===-1?'Hòa nhau!':won?(mode===0?'Hoàn thành màn '+(g.stage+1)+'!':mode===2?'Trụ vững!':'Chiến thắng!'):mode===0||mode===5?'Hết giờ mất rồi':mode===2?'Khách sạn đóng cửa':'Đối thủ thắng ván này'
 return <main className={'hotel-game hotel-live theme-'+profile.theme}>
 <div className="hotel-col-main">
 <div className="hotel-top hotel-top-mobile">
  <b aria-label="Tiền">🪙 {h.cash}</b><b aria-label={stars(h)+' sao'}>{'★'.repeat(stars(h))}<i>{'★'.repeat(5-stars(h))}</i></b>
  {mode===2?<b aria-label={'Còn '+Math.max(0,HEARTS-lossesOf(h))+' lượt lỡ'}>{'❤'.repeat(Math.max(0,HEARTS-lossesOf(h)))}<i>{'❤'.repeat(Math.min(HEARTS,lossesOf(h)))}</i></b>:null}
  <b aria-label="Thời gian" className={g.limit&&g.limit-t<PER*20?'late':''}>⏱ {time(g.limit?g.limit-t:t)}</b>
  {solo&&playing&&<button className="hotel-mini" aria-label="Tạm dừng" title="Tạm dừng (P)" onClick={()=>setPaused(p=>!p)}>{paused?'▶':'Ⅱ'}</button>}
  {solo&&playing&&<button className="hotel-mini" aria-label="Chơi lại" title="Chơi lại (R)" onClick={restartSolo}>⟳</button>}
  <SoundButton sound={sound}/>
 </div>
 <div className="hotel-house">
  <div className="hotel-roof"><span>HOTEL</span></div>
  {Array.from({length:floors},(_,k)=>floors-1-k).map(f=><div className="hotel-floor" key={f}>{[0,1,2,3].map(x=>{
   const i=f*4+x,r=h.rooms[i]
   if(r)return <Room key={i} {...{r,i,t,me}} upgrade={upgrade&&r.state==='free'&&!r.job&&r.tier<3} open={!upgrade&&(chosen?canStay(chosen,r):h.queue.some(q=>canStay(q,r)))} onTap={()=>tap(i)}/>
   return i===next?<button key={i} className="hotel-build" disabled={h.cash<roomPrice(h)||!playing} onClick={()=>command({op:'build',room:i})}>＋ Xây<small>🪙 {roomPrice(h)}</small></button>:<span key={i} className="hotel-none"/>
  })}</div>)}
  <div className="hotel-lobby" aria-label="Sảnh khách sạn">{Array.from({length:LOBBY},(_,i)=>{
   const q=h.queue[i]
   if(!q)return <span key={i}/>
   const left=(q.until-t)/q.patience
   return <button key={q.id} aria-pressed={q.id===pick} className={left<.35?'late':''} onClick={()=>{setUpgrade(false);choose(q.id===pick?null:q.id);sound.play('flip')}} aria-label={types[q.type][0]+', cần phòng '+tiers[q.want][0]}>
   <kbd>{i+1}</kbd><Guest type={q.type} mood={left<.35?1:3}/><small>{row(q.want)}</small><progress max="1" value={left}/></button>
  })}</div>
  {playing&&wait3>0&&<div className="hotel-count">{wait3}</div>}
  {solo&&playing&&paused&&<div className="hotel-end" role="dialog" aria-label="Tạm dừng"><h2>Đang tạm dừng</h2>
   <button className="primary" onClick={()=>setPaused(false)}>▶ Tiếp tục</button>
   <button onClick={restartSolo}>⟳ Chơi lại màn này</button>
   {leaveButton}
  </div>}
  {phase==='end'&&<div className="hotel-end" role="dialog" aria-label="Kết quả"><h2>{title}</h2>
   {mode===0&&won&&<strong className="hotel-medals">{row(medals(g))}<i>{row(3-medals(g))}</i></strong>}
   <p>{mode===2?'Trụ được '+time(t)+' · ':''}{h.served} khách · {h.earned} xu · lỡ {lossesOf(h)} lượt</p>
   {solo&&mode===0&&won&&g.stage<9&&<button className="primary" onClick={()=>local({stage:g.stage+1})}>Màn tiếp theo</button>}
   {solo?<button className={mode===0&&won&&g.stage<9?'':'primary'} onClick={()=>local()}>Chơi lại</button>:
    host===me?<button className="primary" disabled={busy} onClick={()=>request('start')}>Chơi lại</button>:<p>Chờ chủ phòng mở ván mới.</p>}
  </div>}
 </div>
 {mode===4&&playing&&<button className={'hotel-vip'+(g.street?' primary':'')} disabled={!g.street} onClick={()=>command({op:'invite'})}>{g.street?<><span>👑 Khách VIP trên phố · cần phòng {tiers[g.street.want][0]} {row(g.street.want)}</span><progress max={12*PER} value={g.street.until-t}/></>:'Đang chờ khách VIP xuất hiện…'}</button>}
 </div>
 <div className="hotel-col-side">
 <div className="hotel-top hotel-top-desk">
  <b aria-label="Tiền">🪙 {h.cash}</b><b aria-label={stars(h)+' sao'}>{'★'.repeat(stars(h))}<i>{'★'.repeat(5-stars(h))}</i></b>
  {mode===2?<b aria-label={'Còn '+Math.max(0,HEARTS-lossesOf(h))+' lượt lỡ'}>{'❤'.repeat(Math.max(0,HEARTS-lossesOf(h)))}<i>{'❤'.repeat(Math.min(HEARTS,lossesOf(h)))}</i></b>:null}
  <b aria-label="Thời gian" className={g.limit&&g.limit-t<PER*20?'late':''}>⏱ {time(g.limit?g.limit-t:t)}</b>
  {solo&&playing&&<button className="hotel-mini" aria-label="Tạm dừng" title="Tạm dừng (P)" onClick={()=>setPaused(p=>!p)}>{paused?'▶':'Ⅱ'}</button>}
  {solo&&playing&&<button className="hotel-mini" aria-label="Chơi lại" title="Chơi lại (R)" onClick={restartSolo}>⟳</button>}
  <SoundButton sound={sound}/>
 </div>
 {aim&&<div className="hotel-goal"><span>{mode===0?'Màn '+(g.stage+1)+' · ':''}{Math.min(aim[0],aim[1])}/{aim[1]} {aim[2]}</span><progress max={aim[1]} value={aim[0]}/></div>}
 {g.hotels.length>1&&<div className="hotel-race">{g.hotels.map((x,i)=><span key={i} className={i===own?'own':''}><small>{teams[i]}</small>{mode===4?'👑 '+x.vip+'/'+VIPS:'🪙 '+x.earned}</span>)}</div>}
 <div className={'hotel-news'+(ev>=0?' on':'')} role="status">{toast||(ev>=0?events[ev][1]+' '+events[ev][0]+': '+events[ev][2]:hint(g,h,queued)||(season(g)<0?modes[mode][2]:seasons[season(g)].slice(0,2).join(' ')+': '+seasons[season(g)][2]))}</div>
 {chosen&&<p className="hotel-tip"><b>{types[chosen.type][0]}</b> cần phòng {tiers[chosen.want][0]} {row(chosen.want)}. Chạm phòng đang sáng viền.</p>}
 {playing&&<div className="hotel-tools"><button className="hotel-expand-btn" aria-expanded={panel} onClick={()=>{setPanel(!panel);setUpgrade(false)}}>🏗️ Mở rộng</button>
  <button aria-pressed={upgrade} onClick={()=>{setUpgrade(!upgrade);choose(null)}}>⬆ Nâng hạng phòng <kbd>U</kbd></button></div>}
 {upgrade&&<p className="hotel-tip">Chạm một phòng trống để nâng lên hạng cao hơn.</p>}
 {playing&&<div className={'hotel-shop'+(panel?' open':'')}>
  {staff.map(([name,icon,note],i)=><Buy key={name} {...{name,icon,note}} lv={h.staff[i]} cost={hirePrice(h,i)} cash={h.cash} buy={()=>command({op:'hire',item:i})}/>)}
  {extras.map(([name,icon,note],i)=><Buy key={name} {...{name,icon,note}} lv={h.extras[i]} cost={extraPrice(h,i)} cash={h.cash} buy={()=>command({op:'extra',item:i})}/>)}
 </div>}
 {error&&<p role="alert">{error}</p>}
 {!solo&&<p className="hotel-tip">{names.map((x,i)=>(mode===3?(i%2?'🔴 ':'🔵 '):'')+x+(i===me?' (bạn)':'')).join(' · ')}</p>}
 <small className="hotel-keys-hint keys-only">Phím 1–6 chọn khách · U nâng phòng{solo?' · P tạm dừng · R chơi lại':''}</small>
 {leaveButton}
 </div>
 </main>
}
function Buy({name,icon,note,lv,cost,cash,buy}){
 return <button disabled={lv>=3||cash<cost} onClick={buy}><b>{icon} {name}</b><small>{note}</small><span>{lv>=3?'Cấp cao nhất':(lv?'Cấp '+lv+' → ':'')+'🪙 '+cost}</span></button>
}
// Lời nhắc cho hai màn đầu
function hint(g,h,queued){
 if(g.mode!==0||g.stage>1||g.phase!=='play')return ''
 if(h.rooms.some(r=>r?.state==='pay'))return 'Khách trả phòng: chạm 🪙 để thu tiền.'
 if(h.rooms.some(r=>r?.guest?.call!=null&&!r.job))return 'Khách cần giúp: chạm phòng có biểu tượng.'
 if(h.queue.some(q=>bestRoom(h,q.want)>=0))return 'Có khách ở sảnh: chạm khách rồi chạm phòng trống.'
 if(queued)return 'Đang làm việc, chờ thanh tiến độ chạy đầy.'
 if(h.rooms.some(r=>r?.state==='dirty'&&!r.job))return 'Phòng bẩn: chạm 🧹 để dọn.'
 if(h.cash>=roomPrice(h))return 'Đủ tiền rồi: bấm ＋ Xây để thêm phòng.'
 return 'Đợi khách mới tới sảnh.'
}
