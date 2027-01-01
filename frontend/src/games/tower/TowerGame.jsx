import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import {post,errorText} from '../../site'
import {read,save} from '../../storage'
import {askUser} from '../../ask'
import {finishGame} from '../../results'
import {holdSeat,joinAny,startCode} from '../../rooms'
import StartScreen,{Choices} from '../../StartScreen'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import Field from './Field'
import {maps,types,enemies,branches,levels,targetModes,preview,won,waves,create,advance,act,price,damage,range,resale,isBoss,weeklyRules,weekGame,allowed} from './rules.mjs'
import {weekOf} from '../../weekly.mjs'
import './tower.css'

const files={flip,match,miss,win}
export default function TowerGame({player}){
 const key='tower:v1:'+player.type+':'+player.name
 const [invite]=useState(()=>startCode('tower'))
 const [page,set]=useState(invite?'enter':'menu'),[mode,choose]=useState('solo'),[resume,keep]=useState(true),[map,zone]=useState(0),[hard,tough]=useState(0),[endless,stretch]=useState(false),[team,gather]=useState(false)
 const [index,select]=useState(null),[kind,pick]=useState(0),[fast,speed]=useState(false)
 const [code,type]=useState(invite),[room,show]=useState(null),[error,warn]=useState(''),[busy,lock]=useState(false)
 const sound=useGameSounds('tower:sound',files),audio=useRef(sound)
 audio.current=sound
 const state=useRef(),pending=useRef(false),version=useRef(0),snap=useRef(),last=useRef({hp:20,kills:0})
 const [,paint]=useState(0)
 const g=state.current,online=!!room,t=g?.towers[index],live=page==='play'
 const thisWeek=weekOf(),now=weekGame(thisWeek),weekly=weeklyRules[now.rule],weekMap=now.map,free=mode==='solo'||mode==='online'&&!team
 // Thử thách tuần lưu riêng để không đè ván thường, sang tuần mới thì bỏ.
 const box=week=>key+(week===undefined?'':':tuan')
 const saved=()=>{try{const v=JSON.parse(read(box(mode==='weekly'?thisWeek:undefined)));return mode==='weekly'&&v?.week!==thisWeek?null:v}catch{return null}}
 const weekSlot=week=>key+':best:tuan:'+week
 // Mỗi bản đồ, mục tiêu và độ khó giữ kỷ lục riêng.
 const slot=(id,endless,hard)=>key+':best:'+id+(endless?':vo-tan':'')+(hard?':'+hard:'')
 const record=id=>Number(read(slot(id,endless,hard)))||0
 function menu(){
  version.current++;state.current=null;snap.current=null;show(null);warn('');type('');select(null);speed(false);set('menu');keep(true);holdSeat('tower','')
  if(location.search)history.replaceState(null,'','/thu-thanh')
 }
 function begin(resume,again){
  const week=again?again.week!==undefined:mode==='weekly'
  const game=resume?saved():week?create(weekMap,now):create(map,{hard,endless})
  state.current=game;last.current={hp:game.hp,kills:game.kills}
  if(game.week===undefined)zone(game.map);tough(game.hard||0);stretch(!!game.endless);select(null);speed(false);warn('');set('play')
 }
 function update(game,local){
  if(game.hp<last.current.hp)audio.current.play('miss')
  else if(game.kills>last.current.kills)audio.current.play('match')
  last.current={hp:game.hp,kills:game.kills}
  if(['win','loss'].includes(game.phase)){
   if(local){save(box(game.week),'');finishGame('tower',won(game)?1:-1)}
   const completed=game.phase==='win'?waves:game.wave-1
   const best=game.week===undefined?slot(game.map,game.endless,game.hard):weekSlot(game.week)
   if(completed>(Number(read(best))||0))save(best,String(completed))
   set('end');audio.current.play(won(game)?'win':'miss')
  }
  paint(n=>n+1)
 }
 async function request(op,cmd={}){
  if(pending.current)return
  const poll=op==='sync'
  if(!poll){pending.current=true;lock(true);warn('')}
  const id=++version.current
  try{
   const data={code,map,hard,endless,weekly:team,...cmd}
   const r=op==='quick'?await joinAny('tower',data):await post('tower/'+op,data)
   if(version.current!==id)return
   if(op==='leave'){menu();return}
   if(!poll)holdSeat('tower',r.code)
   if(['join','create','quick'].includes(op))history.replaceState(null,'','/thu-thanh?phong='+r.code)
   show(r);type(r.code);if(r.game.week===undefined)zone(r.game.map)
   if(poll)warn(old=>old.startsWith('Đang kết nối')?'':old)
   if(op==='act'){warn(r.notice);audio.current.play(r.notice?'miss':'flip')}
   state.current=r.game;snap.current=performance.now()
   if(r.names.length<2)set('wait')
   else{set('play');update(r.game,false)}
  }catch(e){
   if(id!==version.current)return
   if(poll&&[403,404].includes(e.status)){menu();warn(errorText(e));return}
   if(page==='enter')menu()
   warn(poll?'Đang kết nối lại…':errorText(e))
  }finally{if(!poll){pending.current=false;lock(false)}}
 }
 useEffect(()=>{if(page==='enter')request('join')},[])
 function command(op,branch,extra={}){
  const cmd={op,i:index,kind,id:t?.id,level:t?.level,branch,wave:g.wave,...extra}
  if(online){request('act',cmd);return}
  const msg=act(g,cmd)
  warn(msg);audio.current.play(msg?'miss':'flip')
  update(g,true)
 }
 const kbRef=useRef({})
 kbRef.current={live,g,t,index,busy,online,fast,command,select,pick,speed,set}
 useEffect(()=>{
  if(!live)return
  const onKey=e=>{
   const {g:gm,t:tw,index:idx,busy:bs,online:on,fast:fs,command:cmd,select:sel,pick:pk,speed:sp,set:setPage}=kbRef.current
   if(!gm||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.closest?.('input,select,textarea'))return
   const k=e.key.toLowerCase()
   if(k>='1'&&k<='5'){e.preventDefault();pk(Number(k)-1);return}
   if(e.code==='Escape'){e.preventDefault();if(idx!==null)sel(null);else if(!on)setPage('pause');return}
   if(bs)return
   if(k==='q'&&gm.mobs.length&&gm.ice<=0){e.preventDefault();cmd('ice')}
   else if(k==='w'&&gm.mobs.length&&gm.fire<=0){e.preventDefault();cmd('fire')}
   else if(k==='u'&&tw&&tw.level<3&&gm.gold>=price(tw)){e.preventDefault();cmd('upgrade')}
   else if(k==='s'&&tw){e.preventDefault();cmd('sell')}
   else if(k==='f'&&!on){e.preventDefault();sp(!fs)}
   else if(e.code==='Space'&&!e.repeat&&!e.target.closest?.('button,a')){
    e.preventDefault()
    if(gm.phase==='build')cmd('wave')
    else if(!on)setPage('pause')
   }
  }
  window.addEventListener('keydown',onKey)
  return()=>window.removeEventListener('keydown',onKey)
 },[live])
 useEffect(()=>{
  if(!online||!['play','wait'].includes(page))return
  let stop=false,timer
  async function poll(){
   await request('sync')
   if(!stop)timer=setTimeout(poll,page==='wait'?1000:state.current?.phase==='fight'?700:900)
  }
  timer=setTimeout(poll,250)
  return()=>{stop=true;clearTimeout(timer)}
 },[page,online,code])
 useEffect(()=>{
  if(!live)return
  let previous=performance.now(),stored=0
  const persist=()=>{
   const v=state.current
   if(!online&&v)save(box(v.week),['win','loss'].includes(v.phase)?'':JSON.stringify(v))
  }
  const timer=setInterval(()=>{
   const now=performance.now(),dt=Math.min(.2,(now-previous)/1000)
   previous=now
   const game=state.current
   if(!game)return
   if(!online&&now-stored>1000){persist();stored=now}
   if(game.phase!=='fight')return
   if(online&&now-snap.current>1600)return
   advance(game,dt*(fast&&!online?2:1))
   if(online)paint(n=>n+1)
   else update(game,true)
  },40)
  const pause=()=>{if(!online&&['build','fight'].includes(state.current?.phase))set('pause')}
  const hide=()=>{if(document.hidden)pause()}
  const modal=e=>{if(e.detail?.open)pause()}
  window.addEventListener('blur',pause);document.addEventListener('visibilitychange',hide);window.addEventListener('choivui:modal',modal);window.addEventListener('pagehide',persist)
  return()=>{clearInterval(timer);persist();window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hide);window.removeEventListener('choivui:modal',modal);window.removeEventListener('pagehide',persist)}
 },[live,online,fast])
 const leave=<ModeButton disabled={busy} onClick={async()=>{if(page==='wait'||await askUser('Rời trận? Đồng đội có thể tiếp tục phòng thủ.'))request('leave')}}>Rời phòng</ModeButton>
 const old=page==='menu'&&saved(),boss=g?.mobs.find(m=>isBoss(m.kind))
 const status=error&&<span role="status">{error}</span>
 if(page==='enter')return <Entering/>
 if(page==='menu')return <StartScreen path="thu-thanh" start={()=>{sound.prepare();warn('');if(mode==='online')set('online');else begin(!!old&&resume)}}>
  <Choices title="Chế độ" value={mode} onChange={choose} columns={3} options={[['solo','Chơi đơn'],['weekly','📅 Tuần này'],['online','Online','2–4 người']]}/>
  {mode==='online'&&<Choices title="Luật khi bạn mở phòng" value={team} onChange={gather} options={[[false,'Tự chọn','Bản đồ, mục tiêu, độ khó'],[true,'📅 Tuần này','Cả đội cùng thử thách tuần']]}/>}
  {(mode==='weekly'||mode==='online'&&team)&&<p className="entry-note">{weekly[0]} <b>{weekly[1]}</b> · {weekly[2]}. {maps[weekMap].name}, 12 đợt. Thành tích tuần: {Number(read(weekSlot(thisWeek)))||0}/12</p>}
  {mode!=='online'&&old&&<Choices title="Ván đang lưu" value={resume} onChange={keep} options={[[true,'Chơi tiếp',maps[old.map].name+' · Đợt '+old.wave+(old.endless?' · Vô tận':'')],[false,'Ván mới','Bỏ ván cũ']]}/>}
  {free&&(mode==='online'||!old||!resume)&&<Choices title={mode==='online'?'Bản đồ khi bạn mở phòng':'Bản đồ'} value={map} onChange={zone} columns={2} options={maps.map((m,i)=>[i,m.name,['Dễ','Vừa','Khó','Hai cổng vào','Hai đường riêng'][i]+' · '+record(i)+(endless?' đợt':'/12')])}/>}
  {free&&(mode==='online'||!old||!resume)&&<>
   <Choices title="Mục tiêu" value={endless} onChange={stretch} options={[[false,'12 đợt','Giữ thành là thắng'],[true,'Vô tận','Quái mạnh dần']]}/>
   <Choices title="Độ khó" value={hard} onChange={tough} options={levels.map(([name],i)=>[i,name])}/>
  </>}
  {status}
 </StartScreen>
 return <main className={'tdGame '+(live?'tdLive':'')} onPointerDownCapture={()=>sound.prepare()}>
  <div className="tdBar">
   {live?<><b>♥ {g.hp}</b><strong>🪙 {g.gold}</strong><span>{weeklyRules[g.rule]?.[0]} Đợt {g.wave}{g.endless?'':'/'+waves}</span></>:<h1>Thủ thành</h1>}
   <SoundButton sound={sound}/>
   {live&&online&&leave}
   {(live&&!online||page==='pause')&&<ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>}
   {live&&!online&&<><button onClick={()=>speed(!fast)}>{fast?'2×':'1×'}</button><button aria-label="Tạm dừng" onClick={()=>set('pause')}>Ⅱ</button></>}
  </div>
  {page==='online'&&<FindRoom code={code} type={type} busy={busy} request={request} back={menu}>
    <b>{team?'📅 '+weekly[1]+' · '+maps[weekMap].name+' · 12 đợt':maps[map].name+' · '+(endless?'Vô tận':'12 đợt')+' · '+levels[hard][0]}</b><small>2–4 người cùng xây tháp và dùng chung vàng, kỹ năng, máu thành. Đủ hai người là bắt đầu, người sau vào thêm được.</small>
  </FindRoom>}
  {page==='wait'&&<>
    <h2>Phòng chờ</h2><p>Có thêm một đồng đội là bắt đầu, người sau vẫn vào được.</p>
    <Invite code={code} path="thu-thanh" people={room.names} me={room.seat} size={4}
     rules={[room.game.week!==undefined&&['📅 Tuần này',weeklyRules[room.game.rule][1]],['Bản đồ',maps[room.game.map].name],['Mục tiêu',room.game.endless?'Vô tận':waves+' đợt'],['Độ khó',levels[room.game.hard||0][0]]]} note={(room.game.week===undefined?'':weeklyRules[room.game.rule][2]+'. ')+'Dùng chung vàng, kỹ năng và máu thành.'}/>
    {leave}
  </>}
  {live&&<>
   <div className="tdArena">
    <Field g={g} index={index} select={i=>{select(i);warn('')}} kind={kind}/>
    {boss&&<div className="tdBoss">{enemies[boss.kind]} <progress max={boss.max} value={boss.hp}/></div>}
   </div>
   <div className="tdPanel">
    <div className="tdTools">
     {['ice','fire'].map((k,i)=><button key={k} disabled={busy||!g.mobs.length||g[k]>0} onClick={()=>command(k)}>{i?'☄️ Lửa':'❄️ Băng'}{g[k]>0?' '+Math.ceil(g[k])+'s':''}</button>)}
     {g.phase==='build'?<button className="primary" disabled={busy} onClick={()=>command('wave')}>Đợt {g.wave+1} ▶</button>:<b>👾 {g.mobs.length+g.remaining}</b>}
    </div>
    {g.phase==='build'&&<small>Đợt tới: {preview(g.wave+1,g).map(k=>enemies[k]).join(', ')}</small>}
    {t?<div className="tdDetail">
     <b>{t.level>3?'★ '+branches[t.kind][t.branch][0]:types[t.kind][0]+' · Cấp '+t.level+'/3'}</b>
     <small>Sát thương {damage(t)} · Tầm {range(t)} · {t.level>3?branches[t.kind][t.branch][2]:types[t.kind][6]}</small>
     <div className="tdTools tdTargets" role="group" aria-label="Ưu tiên mục tiêu">
      {targetModes.map(([id,label])=><button key={id} type="button" disabled={busy} aria-pressed={(t.target||'first')===id} onClick={()=>command('target',undefined,{target:id})}>{label}</button>)}
     </div>
     {t.level===3&&<div className="tdTools">{branches[t.kind].map(([name,,note],i)=><button key={name} className="primary" disabled={busy||g.gold<price(t)} onClick={()=>command('upgrade',i)}>{name} {price(t)} 🪙<small>{note}</small></button>)}</div>}
     <div className="tdTools">
      {t.level<3&&<button className="primary" disabled={busy||g.gold<price(t)} onClick={()=>command('upgrade')}>Nâng {price(t)} 🪙 (U)</button>}
      <button disabled={busy} onClick={()=>command('sell')}>Bán +{resale(t)} (S)</button>
      <button onClick={()=>select(null)}>Đóng</button>
     </div>
    </div>:<>
     <div className="tdTypes">{types.map(([name,cost,,, ,color],i)=><button key={name} style={{background:color}} disabled={!allowed(g,i)} aria-pressed={kind===i} onClick={()=>pick(i)}>{i+1}. {name}<small>{cost} 🪙</small></button>)}</div>
     <small>{types[kind][6]}<span className="keys-only"> · Phím: 1–5 tháp, Q/W kỹ năng, F tốc độ, Space gọi đợt</span></small>
     <button className="primary" disabled={busy||index===null||g.gold<types[kind][1]||!allowed(g,kind)} onClick={()=>command('build')}>{index===null?'Chọn ô + trên bản đồ':g.gold<types[kind][1]?'Chưa đủ vàng':'Xây tháp '+types[kind][0]+' · '+types[kind][1]+' 🪙'}</button>
    </>}
    {online&&<small>{(v=>v.length?'Cùng chơi với '+v.join(', '):'Đồng đội đã rời trận')(room.names.filter((_,i)=>i!==room.seat&&!room.away.includes(i)))}</small>}
   </div>
  </>}
  {page==='pause'&&<><h2>Tạm dừng · Đợt {g.wave}</h2><button className="primary" onClick={()=>set('play')}>Tiếp tục</button><small>Ván được lưu, lần sau chọn Chơi tiếp.</small></>}
  {page==='end'&&<>
   <h2>{g.endless?'Trụ được '+(g.wave-1)+' đợt':g.phase==='win'?'🏆 Giữ thành thành công!':'Cổng thành đã vỡ'}</h2>
   <b>{g.rule!==undefined?weeklyRules[g.rule][1]+' · ':''}{maps[g.map].name} · Đợt {g.wave}{g.endless?'':'/'+waves}</b><p>Hạ {g.kills} quái · Còn {g.hp} máu</p>
   {!online&&<button className="primary" onClick={()=>begin(false,g)}>Chơi lại</button>}
   {online&&<button className="primary" disabled={busy} onClick={()=>request('again')}>Thủ lại cùng phòng</button>}
   <ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>
  </>}
  {status}
 </main>
}
