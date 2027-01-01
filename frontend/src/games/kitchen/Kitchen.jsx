import React,{useState,useRef,useEffect} from 'react'
import ModeButton from '../../ModeButton'
import {read,save} from '../../storage'
import {askUser} from '../../ask'
import {finishGame} from '../../results'
import {holdSeat,joinAny,startCode} from '../../rooms'
import StartScreen,{Choices} from '../../StartScreen'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {post,errorText} from '../../site'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {Customer} from './Cover'
import {shops,shifts,busy as cooking,recipe,upgrades,profile,buy,reward,create,advance,act} from './rules.mjs'
import './kitchen.css'

const files={flip,match,miss,win}
function stageText(o,t){
 if(o.leave)return o.text
 if(o.stage==='cook')return t<o.done?'⏳ '+Math.ceil(o.done-t)+'s':'🔥 Lấy ngay '+Math.ceil(o.done+6-t)+'s'
 return {pick:'Chọn nguyên liệu',prep:'Sơ chế',stove:'Đưa lên bếp',plate:'Đem phục vụ',burnt:'Hỏng món!'}[o.stage]
}
function Station({g,o,doIt}){
 const [,icon,,cook,dishes,ingredients]=shops[g.shop]
 const tea=g.shop===3
 if(!o)return <div className="kStation">Đang đón khách…</div>
 const want=recipe(g,o),full=cooking(g)>=g.pans
 return <div className="kStation">
  <strong>{o.vip?'👑 ':''}{icon} Đơn #{o.id} · {dishes[o.dish]}</strong>
  {o.stage==='pick'?<>
   <small>Chọn theo thứ tự</small>
   <div className="kRecipe">{want.map((v,i)=><span key={i} className={i===o.step?'current':''}>{i<o.step?'✓':ingredients[v]}</span>)}</div>
   <div className="kPantry">{ingredients.map((v,i)=><button key={v} onClick={()=>doIt('pick',i)}><kbd>{i+1}</kbd><span>{v.split(' ')[0]}</span>{v.slice(v.indexOf(' ')+1)}</button>)}</div>
  </>:<>
   <div className="kDish">{o.stage==='burnt'?'💨':o.stage==='plate'?icon:o.stage==='cook'?(tea?'🫖':'🍳'):want.map(i=>ingredients[i].split(' ')[0]).join(' ')}</div>
   {o.stage==='prep'&&<button className="primary" onClick={()=>doIt('prep')}>{tea?'Lắc đều':'🔪 Sơ chế'} · {o.step}/2</button>}
   {o.stage==='stove'&&<button className="primary" disabled={full} onClick={()=>doIt('stove')}>{full?'Bếp kín, chờ món chín':cook}</button>}
   {o.stage==='cook'&&(g.time<o.done?<><progress value={g.time-o.started} max={o.done-o.started}/><small>Đang làm món · Có thể chọn đơn khác</small></>:<button className="primary" onClick={()=>doIt('plate')}>{tea?'Rót ra ly':'Lấy món'} · {Math.ceil(o.done+6-g.time)}s</button>)}
   {o.stage==='plate'&&o.drink&&<button className="primary" onClick={()=>doIt('pour')}>🥤 Rót nước mời khách</button>}
   {o.stage==='plate'&&!o.drink&&<button className="primary" onClick={()=>doIt('serve')}>Phục vụ khách #{o.id}</button>}
   {o.stage==='burnt'&&<button onClick={()=>doIt('redo')}>Món đã hỏng · Làm lại</button>}
  </>}
 </div>
}
export default function Kitchen({player}){
 const key='kitchen:v1:'+player.type+':'+player.name
 const [wallet,store]=useState(()=>{try{return JSON.parse(read(key))||profile()}catch{return profile()}})
 const [invite]=useState(()=>startCode('kitchen')),[mode,choose]=useState('solo'),[shift,timing]=useState(0)
 const [shop,select]=useState(0),[page,set]=useState(invite?'enter':'menu'),[code,type]=useState(invite)
 const [room,show]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(''),[selected,focus]=useState(0)
 const sound=useGameSounds('kitchen:sound',files),audio=useRef(sound)
 audio.current=sound
 const ref=useRef(),token=useRef(),version=useRef(0),pending=useRef(false)
 const [,paint]=useState(0)
 const g=ref.current,online=!!room
 const shopId=room?.shop??shop
 const [title,icon,,,dishes]=shops[shopId]
 const order=g?.orders.find(v=>v&&!v.leave&&v.id===selected)||g?.orders.find(v=>v&&!v.leave)
 function persist(data){save(key,JSON.stringify(data));store(data)}
 function purchase(kind,id){
  const data=structuredClone(wallet)
  if(buy(data,kind,id)){persist(data);sound.play('match');if(kind==='shop')select(id)}
 }
 async function pickShop(i){
  const [name,,price]=shops[i]
  if(wallet.open.includes(i))select(i)
  else if(wallet.coins<price)warn('Cần '+price+' xu để mở '+name+'.')
  else if(await askUser('Mở '+name+' với '+price+' xu?'))purchase('shop',i)
 }
 function menu(){
  version.current++;ref.current=null;show(null);type('');warn('');set('menu');holdSeat('kitchen','')
  if(location.search)history.replaceState(null,'','/nha-hang-toc-do')
 }
 function start(){
  token.current='solo'+Date.now()
  ref.current=create(shop,wallet.levels,[player.nick],shift)
  focus(1);warn('');set('play')
 }
 function finish(game,shared=false){
  const data=structuredClone(wallet)
  if(reward(data,game,token.current))persist(data)
  if(!shared)finishGame('kitchen',game.served>=game.goal?1:-1)
  audio.current.play(game.served>=game.goal?'win':'miss')
  set('end');warn('')
 }
 async function request(op,extra={}){
  if(pending.current)return
  const poll=op==='sync'
  if(!poll){pending.current=true;lock(true);warn('')}
  const id=++version.current
  try{
   const data={code,shop,shift,...extra}
   const r=op==='quick'?await joinAny('kitchen',data):await post('kitchen/'+op,data)
   if(id!==version.current)return
   if(op==='leave'){menu();return}
   if(!poll)holdSeat('kitchen',r.code)
   if(['join','create','quick'].includes(op))history.replaceState(null,'','/nha-hang-toc-do?phong='+r.code)
   show(r);type(r.code);token.current=r.token
   if(r.game?.lost>ref.current?.lost)audio.current.play('miss')
   ref.current=r.game
   if(op==='act')feedback(r.notice,extra.kind)
   if(poll)warn(v=>v.startsWith('Đang kết nối')?'':v)
   if(r.game?.end)finish(r.game,true)
   else set(r.game?'play':'wait')
  }catch(e){
   if(id!==version.current)return
   if(poll&&[403,404].includes(e.status)){menu();warn(errorText(e));return}
   if(page==='enter')menu()
   warn(poll?'Đang kết nối lại…':errorText(e))
  }finally{if(!poll){pending.current=false;lock(false)}}
 }
 useEffect(()=>{if(page==='enter')request('join')},[])
 function feedback(msg,kind){
  warn(msg)
  audio.current.play(msg?'miss':kind==='serve'?'match':'flip')
 }
 function doIt(kind,value){
  if(!order||page!=='play')return
  const cmd={id:order.id,rev:order.rev,kind,value}
  if(online){request('act',cmd);return}
  feedback(act(g,0,cmd),kind);paint(n=>n+1)
 }
 useEffect(()=>{
  if(!online||!['wait','play'].includes(page))return
  let timer,stop=false
  async function sync(){
   await request('sync')
   if(!stop)timer=setTimeout(sync,page==='wait'?1000:700)
  }
  timer=setTimeout(sync,300)
  return()=>{stop=true;clearTimeout(timer)}
 },[page,online,code])
 useEffect(()=>{
  if(page!=='play')return
  let last=performance.now()
  const timer=setInterval(()=>{
   const now=performance.now(),lost=g.lost
   const dt=(now-last)/1000;last=now
   // Phòng online: máy chủ quyết định lúc hết ca.
   if(online&&g.time+dt>=90)return
   advance(g,dt)
   if(g.lost>lost)audio.current.play('miss')
   if(g.end)finish(g)
   paint(n=>n+1)
  },90)
  const pause=()=>{if(!online&&!g.end)set('pause')}
  const hide=()=>{if(document.hidden)pause()}
  const onModal=e=>{if(e.detail?.open)pause()}
  window.addEventListener('blur',pause);document.addEventListener('visibilitychange',hide);window.addEventListener('choivui:modal',onModal)
  return()=>{clearInterval(timer);window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hide);window.removeEventListener('choivui:modal',onModal)}
 },[online,page,g])
 const keyRef=useRef()
 keyRef.current={order,g,online,doIt}
 useEffect(()=>{
  if(page!=='play'&&page!=='pause')return
  const onKey=e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,dialog')||document.querySelector('dialog[open]'))return
   const {order:o,g:game,online:isOnline,doIt:run}=keyRef.current
   if(!isOnline&&(e.code==='KeyP'||e.key==='Escape')){e.preventDefault();set(p=>p==='play'?'pause':'play');return}
   if(page!=='play'||!game)return
   if(e.key==='Tab'){
    const list=game.orders.filter(v=>v&&!v.leave)
    if(list.length>1){e.preventDefault();const idx=list.indexOf(o);focus(list[(idx+1)%list.length].id);warn('')}
    return
   }
   if(!o)return
   if(o.stage==='pick'){
    const idx=['Digit1','Digit2','Digit3','Digit4','Digit5'].indexOf(e.code)
    if(idx>=0){e.preventDefault();run('pick',idx)}
    return
   }
   if(e.code==='Space'){
    e.preventDefault()
    if(o.stage==='prep')run('prep')
    else if(o.stage==='stove')run('stove')
    else if(o.stage==='cook'&&game.time>=o.done)run('plate')
    else if(o.stage==='plate')run(o.drink?'pour':'serve')
    else if(o.stage==='burnt')run('redo')
   }
  }
  window.addEventListener('keydown',onKey)
  return()=>window.removeEventListener('keydown',onKey)
 },[page])
 const exit=<ModeButton disabled={busy} onClick={async()=>{if(page==='wait'||await askUser('Rời ca trước khi kết thúc sẽ không nhận xu. Tiếp tục?'))request('leave')}}>Rời phòng</ModeButton>
 const live=page==='play'
 const status=error&&<b role="status">{error}</b>
 if(page==='enter')return <Entering/>
 if(page==='menu')return <StartScreen path="nha-hang-toc-do" start={()=>{sound.prepare();warn('');if(mode==='online')set('online');else start()}}>
  <Choices title="Chế độ" value={mode} onChange={choose} options={[['solo','Chơi đơn','90 giây mỗi ca'],['online','Cùng nấu online','2–4 người']]}/>
  <Choices title={'Quán · Kỷ lục '+wallet.best[shop]+' xu'} value={shop} onChange={pickShop} columns={3} options={shops.map(([n,v,c],i)=>[i,v+' '+n,wallet.open.includes(i)?'Đã mở':'🔒 '+c+' xu'])}/>
  <Choices title={mode==='online'?'Ca khi bạn mở phòng':'Ca làm'} value={shift} onChange={timing} options={shifts.map(([n,note],i)=>[i,n,note])}/>
  <div className="entry-choices"><h2>Bếp của bạn · 🪙 {wallet.coins}</h2>
   <div role="group" aria-label="Bếp của bạn" style={{'--columns':1}}><button type="button" onClick={()=>set('store')}>Nâng cấp nhà hàng</button></div>
  </div>
  {status}
 </StartScreen>
 return <main className={'kGame '+(live?'kLive':'')} onPointerDownCapture={()=>sound.prepare()}>
  <div className="kBar">
   {live?<><b>{icon} {Math.ceil(90-g.time)}s</b><span>✓ {g.served}/{g.goal}</span><b>🪙 {g.cash}</b></>:<><h1>Nhà hàng tốc độ</h1><b>🪙 {wallet.coins}</b></>}
   <SoundButton sound={sound}/>
   {live&&online&&exit}
   {(live&&!online||page==='pause')&&<ModeButton onClick={async()=>{set('pause');if(await askUser('Bỏ ca này và không nhận xu?'))menu()}}>⚙ Đổi chế độ</ModeButton>}
   {live&&!online&&<button aria-label="Tạm dừng" onClick={()=>set('pause')}>Ⅱ</button>}
  </div>
  {page==='store'&&<>
   <h2>Nâng cấp dùng cho mọi quán</h2>
   {upgrades.map(([n,desc,c],i)=>{
    const lv=wallet.levels[i],cost=c*(lv+1)
    return <button key={n} disabled={lv===3||wallet.coins<cost} onClick={()=>purchase('upgrade',i)}>{n} · Cấp {lv}/3 · {lv===3?'Tối đa':cost+' xu'}<small>{desc}</small></button>
   })}
  </>}
  {page==='online'&&<FindRoom code={code} type={type} busy={busy} request={request} back={menu}>
   <b>{icon} {title}</b><small>Đội nấu ở quán người mở phòng chọn, bếp chuẩn cấp 1 cho công bằng.</small>
  </FindRoom>}
  {page==='wait'&&<>
   <h2>Phòng chờ</h2>
   <Invite code={code} path="nha-hang-toc-do" people={room.names} me={room.seat} size={4} busy={busy} change={room.seat===0?v=>request('configure',v):undefined}
    rules={[['Quán',room.shop,shops.map((v,i)=>[i,v[1]+' '+v[0]]),'shop'],['Ca làm',room.shift,shifts.map((v,i)=>[i,v[0]]),'shift']]}
    note="Cùng làm một đơn hoặc chia nhau phục vụ. Ai ở lại hết ca đều nhận toàn bộ doanh thu."/>
   {room.seat===0?<button className="primary" disabled={busy||room.names.length<2} onClick={()=>request('start')}>Mở cửa · {room.names.length}/4</button>:'Chờ chủ phòng…'}
   {exit}
  </>}
  {live&&<>
   <div className={'kOrders'+(g.orders.length>3?' kMany':'')}>{g.orders.map((o,i)=>o?<button key={o.id} disabled={!!o.leave} aria-pressed={order===o} className={o.stage==='cook'&&g.time>=o.done?'kBurning':''} onClick={()=>{focus(o.id);warn('')}}>
    <Customer id={o.id} mood={o.stage==='happy'?'happy':o.until-g.time<5?'angry':''}/>
    <b>{o.vip?'👑':'#'+o.id} {dishes[o.dish]}{o.drink||o.poured?' 🥤':''}</b>
    <progress max={o.patience} value={Math.max(0,o.until-g.time)} style={{accentColor:o.until-g.time<6?'#dc3043':'#189763'}}/>
    <small>{stageText(o,g.time)}</small>
    {online&&o.chef!=null&&<small>👨‍🍳 {g.names[o.chef]}</small>}
   </button>:<span key={'empty'+i}>Ghế trống</span>)}</div>
   <Station g={g} o={order} doIt={doIt}/>
   <small>Bếp {cooking(g)}/{g.pans} · Combo ×{g.combo} · Khách bỏ đi {g.lost} · Món hỏng {g.burnt}<span className="keys-only"> · Phím: 1–5 nguyên liệu, Space nấu/phục vụ, Tab đổi đơn{online?'':' · P tạm dừng'}</span></small>
  </>}
  {page==='pause'&&<><h2>Tạm dừng</h2><button className="primary" onClick={()=>set('play')}>Tiếp tục</button></>}
  {page==='end'&&<>
   <h2>{g.served>=g.goal?'🌟 Đạt mục tiêu!':'Hết ca!'}</h2>
   <b>{title} · Doanh thu {g.cash} xu</b>
   <span>Đã phục vụ {g.served}/{g.goal} · Combo tốt nhất ×{g.best}</span>
   <small>{g.lost} khách bỏ đi · {g.burnt} món hỏng</small>
   {online?g.names.map((n,i)=><span key={i}>{n} · {g.actions[i]} thao tác</span>):<button className="primary" onClick={start}>Chơi lại</button>}
   {online&&<button className="primary" disabled={busy} onClick={()=>request('again')}>Nấu tiếp cùng phòng</button>}
   <ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>
  </>}
  {status}
  {page==='store'&&<button onClick={menu}>Quay lại</button>}
 </main>
}
