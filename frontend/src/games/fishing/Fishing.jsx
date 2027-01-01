import React,{useRef,useEffect,useState} from 'react'
import ModeButton from '../../ModeButton'
import {read,save} from '../../storage'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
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
import {Fish} from './Cover'
import {Pond,Tank} from './Pond'
import {waters,fish,tier,tiers,levels,cost,profile,buy,collect,angler,play,tick,ranking,skies,skyAt,need,quests,today,hook,reel,surging} from './rules.mjs'
import './fishing.css'

const files={flip,match,miss,win}
function Icon({id}){
 return <svg viewBox="-60 -46 115 86" aria-label={fish[id][0]}><Fish id={id}/></svg>
}
export default function Fishing({player}){
 const key='fishing:v1:'+player.type+':'+player.name
 const [invite]=useState(()=>startCode('fishing'))
 const [page,set]=useState(invite?'enter':'menu'),[mode,choose]=useState('solo'),[water,zone]=useState(0),holding=useRef(false),pressed=useRef(false),rest=useRef(0)
 const [paused,setPaused]=useState(false),fromPlay=useRef(false),pauseAt=useRef(0)
 const [room,show]=useState(null),[code,type]=useState(invite),[error,warn]=useState(''),[busy,lock]=useState(false)
 const [solo,update]=useState(()=>angler(player.nick))
 const [data,store]=useState(()=>{try{return JSON.parse(read(key))||profile()}catch{return profile()}})
 const wallet=useRef(data),pending=useRef(false),version=useRef(0),last=useRef('idle')
 const sound=useGameSounds('fishing:sound',files),audio=useRef(sound)
 audio.current=sound
 const online=!!room,live=page==='play',p=room?.self||solo,phase=p.phase
 const pulling=phase==='wait'||phase==='bite',fighting=phase==='fight',sky=online?room?.sky??0:skyAt(Date.now(),water),found=Object.keys(data.album).length,catchFish=p.log.at(-1)
 function persist(v){wallet.current=v;save(key,JSON.stringify(v));store(v)}
 function togglePause(){
  if(online||!live)return
  setPaused(q=>{
   if(!q){pauseAt.current=Date.now();holding.current=false;return true}
   const dt=Date.now()-pauseAt.current
   update(old=>({...old,bite:old.bite?old.bite+dt:old.bite,until:old.until?old.until+dt:old.until}))
   return false
  })
 }
 function menu(){
  setPaused(false);fromPlay.current=false
  version.current++;show(null);update(angler(player.nick));set('menu');warn('');type('');last.current='idle';holdSeat('fishing','')
  if(location.search)history.replaceState(null,'','/cau-ca-thu-gian')
 }
 function toggle(i){
  const v=structuredClone(data)
  if(v.tank.includes(i))v.tank=v.tank.filter(id=>id!==i)
  else if(v.tank.length<8)v.tank.push(i)
  else{warn('Bể đã đủ 8 cá. Chọn một cá trong bể để thay.');return}
  warn('');persist(v)
 }
 async function request(op,extra={}){
  if(pending.current)return
  const poll=op==='sync'
  if(!poll){pending.current=true;lock(true);warn('')}
  const id=++version.current
  try{
   const data={code,water,seq:p.seq,...extra}
   const r=op==='quick'?await joinAny('fishing',data):await post('fishing/'+op,data)
   if(id!==version.current)return
   if(op==='leave'){menu();return}
   if(!poll)holdSeat('fishing',r.code)
   if(['create','join','quick'].includes(op))history.replaceState(null,'','/cau-ca-thu-gian?phong='+r.code)
   const v=structuredClone(wallet.current)
   let changed=false
   for(const f of r.self.log)if(collect(v,f,r.token+':'+f.seq))changed=true
   if(changed)persist(v)
   show(r);type(r.code);zone(r.water)
   if(poll)warn(old=>old.startsWith('Đang kết nối')?'':old)
   set(r.left===null?'wait':r.left===0?'result':'play')
  }catch(e){
   if(id!==version.current)return
   if(poll&&[403,404].includes(e.status)){menu();warn(errorText(e));return}
   if(page==='enter')menu()
   warn(poll?'Đang kết nối lại…':errorText(e))
  }finally{if(!poll){pending.current=false;lock(false)}}
 }
 useEffect(()=>{if(page==='enter')request('join')},[])
 useEffect(()=>{
  if(!online||!['play','wait'].includes(page))return
  let timer,stop=false
  async function sync(){
   await request('sync')
   if(!stop)timer=setTimeout(sync,page==='wait'?1000:['wait','bite'].includes(last.current)?220:900)
  }
  timer=setTimeout(sync,180)
  return()=>{stop=true;clearTimeout(timer)}
 },[online,page,code])
 useEffect(()=>{
  if(!live||online||!pulling||paused)return
  const timer=setInterval(()=>update(old=>{
   const v={...old};tick(v,Date.now());v.ms=Math.max(0,v.until-Date.now());return v
  }),60)
  return()=>clearInterval(timer)
 },[live,online,pulling,paused])
 useEffect(()=>{
  if(!live||!fighting||paused)return
  let frame,last=performance.now()
  function pull(now){
   const dt=Math.min(.05,(now-last)/1000);last=now
   update(old=>{const v={...old};reel(v,holding.current,dt,wallet.current.gear[0]);return v})
   frame=requestAnimationFrame(pull)
  }
  const off=()=>{holding.current=false}
  frame=requestAnimationFrame(pull)
  window.addEventListener('blur',off)
  return()=>{cancelAnimationFrame(frame);off();window.removeEventListener('blur',off)}
 },[live,fighting,paused])
 useEffect(()=>{
  // Cá kéo dây thành công được cộng vào túi đúng một lần.
  if(online||phase!=='caught'||!p.catch)return
  const next=structuredClone(wallet.current)
  if(collect(next,p.catch,'keo:'+p.token))persist(next)
 },[phase])
 useEffect(()=>{
  if(!live||last.current===phase)return
  // Vừa kéo xong thì nghỉ nửa giây, để cú chạm thừa không thả câu tiếp.
  if(last.current==='fight')rest.current=Date.now()+500
  last.current=phase
  const cue={wait:'flip',bite:'match',caught:'win',early:'miss',miss:'miss',fight:'match',snap:'miss',away:'miss'}[phase]
  if(cue)audio.current.play(cue)
 },[phase,live])
 function cast(){
  if(busy||fighting||Date.now()<rest.current)return
  const op=pulling?'pull':'cast'
  if(online){request(op);return}
  const v={...solo,log:[],catch:null,token:solo.seq+':'+Date.now()}
  play(v,op,Date.now(),water,data.gear,Math.random,sky)
  if(v.phase==='caught'&&!hook(v)){
   const next=structuredClone(data);collect(next,v.log[0]);persist(next)
  }
  update(v)
 }
 useEffect(()=>{
  if(!live)return
  const handle=e=>{
   if(e.type==='keyup'){if(e.code==='Space')holding.current=false;return}
   if((e.code==='KeyP'||e.code==='Escape')&&!online&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!document.querySelector('dialog[open]')){
    e.preventDefault();togglePause();return
   }
   if(paused)return
   if(e.code==='Space'&&!e.altKey&&!e.ctrlKey&&!document.querySelector('dialog[open]')){
    e.preventDefault()
    if(fighting)holding.current=true
    else if(!e.repeat)cast()
   }
  }
  window.addEventListener('keydown',handle);window.addEventListener('keyup',handle)
  return()=>{window.removeEventListener('keydown',handle);window.removeEventListener('keyup',handle)}
 },[live,pulling,phase,p.seq,busy,paused,online])
 const exit=<ModeButton disabled={busy} onClick={async()=>{if(page==='wait'||await askUser('Rời cuộc thi? Cá đã câu vẫn được giữ.'))request('leave')}}>Rời phòng</ModeButton>
 const status=error&&<span role="status">{error}</span>
 if(page==='enter')return <Entering/>
 if(page==='menu')return <StartScreen path="cau-ca-thu-gian" start={()=>{sound.prepare();warn('');set(mode==='online'?'online':'play')}}>
  <Choices title="Chế độ" value={mode} onChange={m=>{if(m==='solo'&&found<need[water])zone(0);choose(m)}} options={[['solo','Câu tự do','Không tính giờ'],['online','Thi câu online','2–8 người']]}/>
  <Choices title={mode==='online'?'Vùng nước khi bạn mở phòng':'Vùng nước'} value={water} onChange={i=>{if(mode==='solo'&&found<need[i])warn('Sưu tầm '+need[i]+' loài để mở '+waters[i][0]+'.');else{warn('');zone(i)}}} columns={2} options={waters.map(([name,note],i)=>[i,name,mode==='solo'&&found<need[i]?'🔒 Cần '+need[i]+' loài':note])}/>
  <div className="entry-choices"><h2>Nhiệm vụ hôm nay</h2>{quests(structuredClone(data),today()).map(q=><p key={q.name} style={{margin:'4px 0'}}>{q.have>=q.target?'✅':'▫️'} {q.name} · {q.have}/{q.target} · {q.coins} xu</p>)}</div>
  <div className="entry-choices"><h2>Đồ của bạn · 🪙 {data.coins} xu · {found}/24 loài</h2>
   <div role="group" aria-label="Đồ của bạn" style={{'--columns':2}}><button type="button" onClick={()=>set('gear')}>Nâng cấp cần và mồi</button><button type="button" onClick={()=>set('tank')}>Bể cá · {data.tank.length}/8</button></div>
  </div>
  {status}
 </StartScreen>
 return <main className="fishGame" onPointerDownCapture={()=>sound.prepare()}>
  <div className="fishBar">
   <h1>{live?waters[water][0]:'Câu cá thư giãn'}</h1>
   {live&&online?<b>⏱ {Math.ceil(room.left/1000)}s</b>:<b>🪙 {data.coins}</b>}
   <div style={{display:'flex',gap:6,alignItems:'center'}}>
    {live&&!online&&<>
     <button type="button" onClick={()=>{fromPlay.current=true;setPaused(false);set('gear')}} aria-label="Tiệm đồ câu" title="Tiệm đồ câu">🎣<span className="fishWord"> Tiệm</span></button>
     <button type="button" onClick={()=>{fromPlay.current=true;setPaused(false);set('tank')}} aria-label="Bể cá" title="Bể cá">🐠<span className="fishWord"> Bể</span> {data.tank.length}/8</button>
     <button type="button" onClick={togglePause} aria-label={paused?'Tiếp tục':'Tạm dừng'}>{paused?'▶':'Ⅱ'}</button>
    </>}
    <SoundButton sound={sound}/>
   </div>
  </div>
  {page==='gear'&&<>
   <h2>Tiệm đồ câu</h2>
   {levels.map((list,i)=>{
    const n=data.gear[i],price=cost(n)
    return <div key={i} className="fishCard">
      <b>{i?'🪱':'🎣'} {list[n]} · Cấp {n+1}/5</b>
      <small>{i?'Cơ hội gặp cá hiếm trở lên '+(28+n*7)+'%':'Thời gian giật '+((1650+n*280)/1000).toFixed(2)+' giây'}</small>
      <button disabled={!price||price>data.coins} onClick={()=>{const v=structuredClone(data);if(buy(v,i)){persist(v);sound.play('win')}}}>{price?list[n+1]+' · '+price+' xu':'Đã tối đa'}</button>
    </div>
   })}
   <small>Nâng cấp dùng lâu dài khi câu tự do. Cuộc thi dùng trang bị tiêu chuẩn.</small>
  </>}
  {page==='tank'&&<>
    <Tank ids={data.tank}/>
    <b>Bể cá {data.tank.length}/8 · Bộ sưu tập {Object.keys(data.album).length}/24</b>
    <small>Chạm thẻ cá đã bắt để thêm vào bể hoặc cất lại. Số cân là kỷ lục từng loài.</small>
    <div className="fishAlbum">{waters.map(([name],j)=><section key={name}>
      <h2>{name}</h2><div className="fishGrid">{fish.map(([label],i)=>{
       if(Math.floor(i/6)!==j)return null
       const owned=data.album[i]
       return <button key={i} disabled={!owned} aria-pressed={data.tank.includes(i)} onClick={()=>toggle(i)}>
         {owned?<Icon id={i}/>:<span>?</span>}
         {label}<small>{tiers[tier(i)]}{owned?' · '+owned.count+' con · '+owned.weight+' kg':''}</small>
       </button>
      })}</div>
    </section>)}</div>
  </>}
  {page==='online'&&<FindRoom code={code} type={type} busy={busy} request={request} back={menu}>
    <b>{waters[water][0]} · 90 giây</b>
    <small>Mọi người dùng cùng loại cần và mồi. Điểm dựa trên độ hiếm, cân nặng và thời điểm giật.</small>
  </FindRoom>}
  {page==='wait'&&<>
   <h2>Phòng chờ</h2>
   <Invite code={code} path="cau-ca-thu-gian" people={room.players.map(v=>v.name)} me={room.seat} size={8} busy={busy} change={room.seat===0?v=>request('configure',v):undefined}
    rules={[['Vùng nước',room.water,waters.map((v,i)=>[i,v[0]]),'water'],['Thời gian','90 giây']]} note="Mọi người dùng cùng loại cần và mồi."/>
   {room.seat===0?<button className="primary" disabled={busy||room.players.length<2} onClick={()=>request('start')}>Bắt đầu thi</button>:'Chờ chủ phòng bắt đầu…'}
   {exit}
  </>}
  {live&&<>
    <div className="fishWater">
      <Pond id={water} phase={phase}/>
      {phase==='caught'&&<div className="fishCatch"><Icon id={catchFish.id}/><div><b>{fish[catchFish.id][0]}</b>
        <small>{tiers[tier(catchFish.id)]} · {catchFish.weight} kg</small>
        <small>{catchFish.perfect?'Giật chuẩn! ':''}+{catchFish.coins} xu {online&&' · +'+catchFish.points+' điểm'}</small></div></div>}
    </div>
    <div role="status" className="fishStatus">{paused?'Đang tạm dừng (nhấn P để tiếp tục)':({idle:'Thả câu rồi chờ phao chìm nhé!',wait:'Phao đang nhấp nhô… Chờ dấu !',bite:'Cá cắn câu! Giật ngay!',early:'Bạn giật hơi sớm. Chờ dấu ! nhé.',miss:'Cá đã tuột mất!',fight:p.tension>72?'Dây sắp đứt! Thả tay ra!':surging(p)?'Cá đang vùng! Thả lỏng dây.':'Cá lớn! Giữ nút để thu dây.',snap:'Dây căng quá nên đứt mất!',away:'Cá chạy mất rồi!',caught:'Đã thêm vào bộ sưu tập.'}[phase])}</div>
    {fighting?<>
     <label>Thu dây<progress value={p.line} max="100"/></label>
     <label>Độ căng<progress className={p.tension>72?'fishTight':''} value={p.tension} max="100"/></label>
    </>:<progress value={phase==='bite'?p.ms:0} max={1650+skies[sky][3]+(online?0:data.gear[0]*280)}/>}
    <button disabled={busy||paused} className={'primary '+(phase==='bite'||fighting&&!surging(p)&&p.tension<72?'fishNow':'')}
     onClick={e=>{
      // Nhả tay sau khi thu dây không được tính là bấm thả câu.
      if(e.detail&&pressed.current){pressed.current=false;return}
      cast()
     }}
     onPointerDown={e=>{pressed.current=fighting;if(fighting){e.currentTarget.setPointerCapture(e.pointerId);holding.current=true}}} onPointerUp={()=>{holding.current=false}} onLostPointerCapture={()=>{holding.current=false}}>{fighting?'Giữ để thu dây':pulling?'Giật cần':'Thả câu'}</button>
    <small>{skies[sky][0]} · {online?'Cần và mồi tiêu chuẩn':levels[0][data.gear[0]]+' · '+levels[1][data.gear[1]]}<span className="keys-only"> · Bấm nút hoặc nhấn Space</span></small>
    {online&&exit}
  </>}
  {page==='result'&&<h2>🏆 Kết quả cuộc thi</h2>}
  {online&&(page==='result'||live)&&<ol className="fishRanks">{ranking(room.players).map((v,i)=><li key={i}><b>{v.name}{room.players[room.seat]===v?' (bạn)':''}</b> · {v.count} cá · {v.score} điểm</li>)}</ol>}
  {status}
  {page==='result'&&<button className="primary" disabled={busy} onClick={()=>request('again')}>Thi lại cùng phòng</button>}
  {['gear','tank'].includes(page)&&<button onClick={()=>{if(fromPlay.current){fromPlay.current=false;set('play')}else menu()}}>{fromPlay.current?'Quay lại câu cá':'Quay lại'}</button>}
  {(page==='result'||live&&!online)&&<ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>}
 </main>
}
