import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import {post,errorText} from '../../site'
import {pace,turned} from '../../pace'
import {read,save} from '../../storage'
import {askUser} from '../../ask'
import {finishGame} from '../../results'
import {holdSeat,joinAny,startCode} from '../../rooms'
import StartScreen,{Choices} from '../../StartScreen'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import flip from '../memory/audio/flip.mp3'
import win from '../memory/audio/win.mp3'
import {weapons,skills,types,traits,create,input,choose,dash,advance,finalWave,maps,levels,place,wading,won,bosses,weeklyRules,weekGame} from './rules.mjs'
import {draw,suits} from './scene'
import {weekOf} from '../../weekly.mjs'
import './zombie.css'

const files={match,miss,flip,win}
const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]}
export default function Zombie({player}){
 const key='zombie:best:'+player.type+':'+player.name
 const [invite]=useState(()=>startCode('zombie'))
 const [page,set]=useState(invite?'enter':'menu'),[mode,pickMode]=useState('solo'),[map,chart]=useState(0),[hard,tough]=useState(0),[endless,stretch]=useState(false),[team,gather]=useState(false)
 const rule={map,level:hard,endless,weekly:team}
 const [gun,pick]=useState(()=>{const n=Number(read(key+':gun'));return weapons[n]?n:0}),[group,category]=useState(weapons[gun][1])
 const [code,type]=useState(invite),[room,show]=useState(null),[busy,lock]=useState(false),[error,warn]=useState('')
 const sound=useGameSounds('zombie:sound',files)
 const audio=useRef(sound),state=useRef(),stick=useRef(),control=useRef({x:0,y:0}),canvas=useRef(),pending=useRef(null),snap=useRef()
 const [,render]=useState(0)
 audio.current=sound
 const seat=room?.seat??0,online=!!room,g=state.current,p=g?.players[seat]
 // Chế độ 12 đợt tính mạng hạ, vô tận tính số đợt.
 const week=weekOf(),now=weekGame(week),weekly=weeklyRules[now.rule],weekNote=weekly[2]+'. '+maps[now.map].name+', súng '+weapons[now.gun][0]+'.',shared=room?!!room.rule?.weekly:team
 const record=mode==='weekly'?key+':tuan:'+week:key+(endless?':vo-tan':'')+(hard?':'+hard:'')
 const best=()=>Number(read(record))||0
 function menu(){
  show(null);state.current=null;snap.current=null;pending.current=null;type('');warn('');set('menu')
  holdSeat('zombie','')
  if(location.search)history.replaceState(null,'','/sinh-ton-zombie')
 }
 function arm(i){
  pick(i);save(key+':gun',String(i))
  if(page==='wait')request('join',i)
 }
 function start(){
  state.current=mode==='weekly'?create([{name:player.nick,gun:now.gun}],now):create([{name:player.nick,gun}],rule)
  set('play')
 }
 function end(game){
  const score=game.endless?game.wave:game.players[seat].kills
  if(!online)finishGame('zombie',won(game)?1:-1)
  if(!online&&score>best())save(record,String(score))
  audio.current.play(won(game)?'win':'miss')
  set('end')
 }
 async function request(op,weapon=gun,extra={}){
  if(busy)return
  lock(true);warn('')
  try{
   const data={code,gun:weapon,...rule,...extra}
   const r=op==='quick'?await joinAny('zombie',data):await post('zombie/'+op,data)
   if(op==='leave'){menu();return}
   holdSeat('zombie',r.code)
   show(r);type(r.code)
   history.replaceState(null,'','/sinh-ton-zombie?phong='+r.code)
   state.current=r.game
   set(!r.game?'wait':['win','loss'].includes(r.game.phase)?'end':'play')
  }catch(e){if(page==='enter')menu();warn(errorText(e))}
  finally{lock(false)}
 }
 useEffect(()=>{if(page==='enter')request('join')},[])
 useEffect(()=>{
  if(!online||busy||!['wait','play'].includes(page))return
  let stopped=false,timer,failures=0,sent={x:0,y:0}
  async function sync(){
   try{
    const choice=pending.current
    sent={...control.current}
    const r=await post('zombie/sync',{code,...control.current,...choice})
    if(stopped)return
    failures=0;warn(v=>v.startsWith('Đang kết nối')?'':v)
    if(choice&&choice===pending.current)pending.current=null
    if(!r.game)show(r)
    else if(['win','loss'].includes(r.game.phase)){state.current=r.game;end(r.game);return}
    else if(page==='wait'){show(r);state.current=r.game;set('play')}
    else snap.current=r.game
   }catch(e){
    if(stopped)return
    if([403,404].includes(e.status)){menu();warn(errorText(e));return}
    failures++;warn('Đang kết nối lại…')
   }
   if(!stopped)timer=failures||page==='wait'?pace(sync,1000):pace(sync,120,300,()=>pending.current||turned(control.current,sent))
  }
  sync()
  return()=>{stopped=true;timer?.()}
 },[page,online,code,busy,seat])
 function upgrade(index){
  if(!g||g.phase!=='upgrade'||!p.choices?.length)return
  if(online)pending.current={choice:index,level:g.level}
  else choose(g,seat,index)
  sound.play('flip');render(n=>n+1)
 }
 useEffect(()=>{
  if(page!=='play')return
  let frame,previous=performance.now(),hud=0,shown='',kills=g.kills,level=g.level,life=p.hp
  const keys=new Set()
  function loop(now){
   const dt=Math.min(.09,Math.max(0,(now-previous)/1000));previous=now
   if(snap.current){state.current=snap.current;snap.current=null}
   const game=state.current
   if(!game||['win','loss'].includes(game.phase))return
   const me=game.players[seat]
   if(!online){
    input(game,0,control.current.x,control.current.y)
    if(game.phase==='play')advance(game,dt)
   }else if(game.phase==='play'){
    // Interpolate movement locally between authoritative room updates.
    for(const v of game.players)if(v.hp>0&&!v.left){
     const dir=v===me?control.current:{x:v.dx,y:v.dy}
     const speed=155*(1+.15*v.stats[2])*(wading(game,v)?.6:1)*dt/Math.max(1,Math.hypot(dir.x,dir.y))
     v.x+=dir.x*speed;v.y+=dir.y*speed;place(game,v,16)
    }
    for(const b of game.shots){b.x+=b.vx*dt;b.y+=b.vy*dt}
    for(const e of game.enemies){
     const me=game.players.filter(v=>v.hp>0&&!v.left).some(v=>Math.hypot(v.x-e.x,v.y-e.y)<210)
     const step=e.type===4&&me?0:e.speed*(e.slow>0?.48:1)*dt
     e.x+=Math.cos(e.angle||0)*step;e.y+=Math.sin(e.angle||0)*step;place(game,e,e.r)
    }
   }
   if(game.level>level)audio.current.play('win')
   else if(me.hp<life)audio.current.play('miss')
   else if(game.kills>kills)audio.current.play('match')
   kills=game.kills;level=game.level;life=me.hp
   draw(canvas.current,game,seat,stick.current)
   if(now-hud>80){
    hud=now
    // Chỉ dựng lại giao diện khi số trên màn hình đổi.
    const boss=game.enemies.find(e=>e.type===3)
    const sum=[game.phase,game.wave,game.level,game.kills,game.xp,game.need,Math.ceil(game.wait),boss&&Math.ceil(boss.hp),me.choices,me.stats,me.gun,pending.current?.level,Math.ceil(me.dashCd||0),(me.dashCd||0)>0,...game.players.map(v=>[Math.ceil(v.hp),v.left])].join()
    if(sum!==shown){shown=sum;render(n=>n+1)}
   }
   if(['win','loss'].includes(game.phase)){end(game);return}
   frame=requestAnimationFrame(loop)
  }
  const clear=()=>{keys.clear();control.current={x:0,y:0};stick.current=null}
  const pause=()=>{clear();if(!online&&state.current?.phase==='play')set('pause')}
  const hide=()=>{if(document.hidden)pause()}
  const onModal=e=>{if(e.detail?.open)pause()}
  const change=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return
   const game=state.current
   if(e.type==='keydown'&&!e.repeat){
    if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();pause();return}
    if(e.code==='KeyR'&&!online){e.preventDefault();start();return}
    if(e.code==='Space'&&!online&&game?.phase==='play'){e.preventDefault();if(dash(game,seat))audio.current.play('flip');return}
    if(game?.phase==='upgrade'&&['Digit1','Digit2','Digit3'].includes(e.code)){
     const idx=Number(e.code.slice(5))-1
     if(game.players[seat]?.choices?.[idx]!==undefined){e.preventDefault();upgrade(idx);return}
    }
   }
   if(!arrows[e.code])return
   e.preventDefault()
   if(e.type==='keydown')keys.add(e.code)
   else keys.delete(e.code)
   const u=control.current;u.x=u.y=0
   for(const k of keys){u.x+=arrows[k][0];u.y+=arrows[k][1]}
  }
  window.addEventListener('blur',pause);document.addEventListener('visibilitychange',hide);window.addEventListener('choivui:modal',onModal)
  window.addEventListener('keydown',change);window.addEventListener('keyup',change)
  frame=requestAnimationFrame(loop)
  return()=>{
   clear();cancelAnimationFrame(frame);window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hide);window.removeEventListener('choivui:modal',onModal)
   window.removeEventListener('keydown',change);window.removeEventListener('keyup',change)
  }
 },[page,online,seat])
 const live=page==='play',boss=g?.enemies.find(e=>e.type===3)
 const exit=<ModeButton disabled={busy} onClick={async()=>{if(page==='wait'||await askUser('Rời đội và kết thúc lượt chơi của bạn?'))request('leave')}}>Rời phòng</ModeButton>
 const armory=<div className="entry-choices zArmory">
   <h2>Vũ khí · {weapons[gun][0]}</h2>
   <div role="group" aria-label="Loại vũ khí" className="zTypes" style={{'--columns':3}}>{Object.entries(types).map(([k,label])=><button type="button" key={k} aria-pressed={k===group} onClick={()=>category(k)}>{label}</button>)}</div>
   <div role="group" aria-label="Vũ khí" style={{'--columns':2}}>{weapons.map(([name,t,damage,delay,count,trait],i)=>t===group&&<button type="button" key={name} disabled={busy} aria-pressed={i===gun} onClick={()=>arm(i)}>{name}<small>{traits[trait]} · {damage}{count>1?'×'+count:''} sát thương · {delay}s</small></button>)}</div>
  </div>
 const status=error&&<span role="status">{error}</span>
 if(page==='enter')return <Entering/>
 if(page==='menu')return <StartScreen path="sinh-ton-zombie" start={()=>{sound.prepare();warn('');if(mode==='online')set('online');else start()}}>
   <Choices title="Chế độ" value={mode} onChange={pickMode} columns={3} options={[['solo','Chơi đơn','Một mình'],['weekly','📅 Tuần này','Luật đổi mỗi tuần'],['online','Online','2–4 người']]}/>
   {mode==='online'&&<><small>Bản đồ, luật và độ khó dưới đây áp dụng khi bạn tạo phòng.</small>
   <Choices title="Luật phòng" value={team} onChange={gather} options={[[false,'Tự chọn','Bản đồ, mục tiêu, độ khó'],[true,'📅 Tuần này','Cả đội cùng thử thách tuần']]}/>
   {team&&<p className="entry-note">{weekly[0]} <b>{weekly[1]}</b> · {weekNote}</p>}</>}
   {mode!=='online'&&<p className="entry-note">{mode==='weekly'&&<>{weekly[0]} <b>{weekly[1]}</b> · {weekNote} </>}Kỷ lục {best()+(mode==='solo'&&endless?' đợt':' mạng hạ')}</p>}
   {mode!=='weekly'&&!(mode==='online'&&team)&&<><Choices title="Bản đồ" value={map} onChange={chart} columns={2} options={maps.map((m,i)=>[i,m.name,m.note])}/>
   <Choices title="Mục tiêu" value={endless} onChange={stretch} options={[[false,'12 đợt','Sống sót là thắng'],[true,'Vô tận','Trụ càng lâu càng tốt']]}/>
   <Choices title="Độ khó" value={hard} onChange={tough} options={levels.map(([name],i)=>[i,name])}/>
   {armory}</>}
   {status}
 </StartScreen>
 return <main className={'zGame '+(live?'zLive':'')} onPointerDownCapture={()=>sound.prepare()}>
  <div className="zBar">
   {live?<><b>{weeklyRules[g.rule]?.[0]} Đợt {g.wave}{g.endless?'':'/'+finalWave}</b><span>Cấp {g.level}</span><strong>♥ {Math.ceil(p.hp)}/{p.max}</strong><b>☠ {g.kills}</b></>:<h1>Sinh tồn Zombie</h1>}
   <SoundButton sound={sound}/>
   {live&&online&&exit}
   {(live&&!online||page==='pause')&&<ModeButton onClick={async()=>{set('pause');if(await askUser('Bỏ ván đang chơi?'))menu()}}>⚙ Đổi chế độ</ModeButton>}
   {live&&!online&&<button aria-label="Tạm dừng" onClick={()=>set('pause')}>Ⅱ</button>}
  </div>
  {page==='online'&&<FindRoom code={code} type={type} busy={busy} request={request} back={menu}><b>{team?'📅 '+weekly[1]:weapons[gun][0]}</b></FindRoom>}
  {page==='wait'&&<>
   <h2>Phòng chờ</h2>
   <Invite code={code} path="sinh-ton-zombie" people={room.users.map(v=>({name:v.name,tag:!shared&&weapons[v.gun][0]}))} me={seat} size={4} busy={busy} change={seat===0?v=>request('configure',undefined,v):undefined}
    rules={[['Luật',shared,[[false,'Tự chọn'],[true,'📅 Tuần này']],'weekly'],...shared?[['Thử thách',weekly[0]+' '+weekly[1]]]:[['Bản đồ',room.rule?.map??0,maps.map((v,i)=>[i,v.name]),'map'],['Độ khó',room.rule?.level??0,levels.map((v,i)=>[i,v[0]]),'level'],['Số đợt',!!room.rule?.endless,[[false,finalWave+' đợt'],[true,'Vô tận']],'endless']]]}
    note={(shared?weekNote+' ':'')+'Đứng gần đồng đội bị hạ trong 2 giây để hồi sinh họ.'}/>
   {seat===0?<button className="primary" disabled={busy||room.users.length<2} onClick={()=>request('start')}>Bắt đầu · {room.users.length}/4</button>:'Đang chờ chủ phòng…'}
   {!shared&&armory}
   {exit}
  </>}
  {live&&<>
   <div className="zField">
    <canvas ref={canvas} aria-label="Đấu trường Zombie" onPointerDown={e=>{
     if(stick.current)return
     const r=e.currentTarget.getBoundingClientRect()
     e.currentTarget.setPointerCapture(e.pointerId)
     stick.current={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top,sx:e.clientX,sy:e.clientY,dx:0,dy:0}
    }} onPointerMove={e=>{
     const s=stick.current
     if(s?.id!==e.pointerId)return
     const x=e.clientX-s.sx,y=e.clientY-s.sy,n=Math.max(35,Math.hypot(x,y))
     control.current.x=s.dx=x/n;control.current.y=s.dy=y/n
    }} onLostPointerCapture={e=>{if(stick.current?.id===e.pointerId){stick.current=null;control.current={x:0,y:0}}}}/>
    {boss&&<div className="zBoss">{bosses[boss.kind]||'Trùm'} <progress value={boss.hp} max={boss.max}/></div>}
    {p.hp<=0&&<b className="zDown">Chờ đồng đội hồi sinh…</b>}
    {g.phase==='upgrade'&&<div className="zUpgrade">
      <b>Cấp {g.level} · Chọn một kỹ năng (phím 1–3) {online&&Math.ceil(g.wait)+'s'}</b>
      {p.choices?.length&&!pending.current?p.choices.map((id,i)=><button key={id} onClick={()=>upgrade(i)}>[{i+1}] {skills[id][0]} · Lv.{p.stats[id]}→{p.stats[id]+1}<small>{skills[id][1]}</small></button>):<span>Chờ đồng đội chọn…</span>}
    </div>}
   </div>
   <div className="zProgress"><b>{p.stats[9]?'★ ':''}{weapons[p.gun][0]}</b><progress value={g.xp} max={g.need}/><small>XP {g.xp}/{g.need}</small>{!online&&<button type="button" disabled={(p.dashCd||0)>0} onClick={()=>{if(dash(g,seat))audio.current.play('flip')}}>{(p.dashCd||0)>0?`⚡ ${Math.ceil(p.dashCd)}s`:'⚡ Lướt'}</button>}</div>
   <small>{online?g.players.map((v,i)=>!v.left&&<span key={i}><i className="zSuit" style={{background:suits[i]}}/>{v.name} ♥{Math.ceil(v.hp)}　</span>):<span className="keys-only">WASD / mũi tên chạy · Space lướt né · 1–3 chọn kỹ năng · P/Esc dừng · R chơi lại</span>}</small>
  </>}
  {page==='pause'&&<><h2>Tạm dừng</h2><button className="primary" onClick={()=>set('play')}>Tiếp tục</button></>}
  {page==='end'&&<>
   <h2>{g.endless?'Trụ được tới đợt '+g.wave:g.phase==='win'?'Đã sống sót qua 12 đợt!':'Đội đã gục ngã'}</h2>
   <b>Đợt {g.wave} · Cấp {g.level} · Hạ {g.kills} zombie</b>
   {g.players.map((v,i)=><span key={i}>{v.name} · {weapons[v.gun][0]} · {v.kills} mạng hạ</span>)}
   {!online&&<button className="primary" onClick={start}>Chơi lại</button>}
   {online&&<button className="primary" disabled={busy} onClick={()=>request('again')}>Chơi lại cùng phòng</button>}
   <ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>
  </>}
  {status}
 </main>
}
