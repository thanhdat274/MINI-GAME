import React,{useEffect,useRef,useState} from 'react'
import { later } from '../../later'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import shield from '../ship/audio/shield.wav'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import {start,act,owner,score,modes,goals,limits,events,event,forecast,catalog,cost,count,seasons,season,guest} from './rules.mjs'
import {Ride} from './Cover'
import './park.css'

const path='quan-ly-cong-vien-giai-tri',files={flip,match,shield,victory,loss}
function load(mode){
 try{
  const g=JSON.parse(localStorage.getItem('park-v1-'+mode))
  if(g?.mode===mode&&g.parks?.[0]?.lots?.length===12)return g
 }catch{}
}
export default function Park(){
 const [mode,choose]=useState(0),[solo,store]=useState(()=>load(0)),[page,choosePage]=useState(false)
 const [slot,select]=useState(0),[opening,open]=useState(0)
 const [code,type]=useState(()=>startCode('park')),[online,lobby]=useState(!!code)
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const lock=useRef(false),request=useRef(),seq=useRef(0),heard=useRef(null)
 const sound=useGameSounds('park:sound',files)
 function menu(){
  choosePage(false);select(0)
  seq.current++;lock.current=false;wait(false);set(null);type('');lobby(false);warn('')
  holdSeat('park','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(lock.current)return
  const id=++seq.current
  if(op!=='sync'){lock.current=true;wait(true)}
  try{
   const data={code,mode,...patch}
   const r=op==='quick'?await joinAny('park',data):await post('park/'+op,data)
   if(seq.current!==id)return
   if(r.left)return menu()
   if(!s){
    type(r.code);holdSeat('park',r.me<0?'':r.code)
    history.replaceState(null,'','/'+path+'?phong='+r.code)
   }
   set(r)
   if(op!=='sync')warn(r.rejected?'Công viên đã thay đổi. Kiểm tra ô đất và ngân sách rồi thử lại.':'')
   else warn(old=>old===errorText({})?'':old)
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
  async function poll(){await request.current('sync');if(!stop)t=later(poll,750)}
  t=later(poll,800)
  return ()=>{stop=true;t?.()}
 },[s?.code])
 const game=s?s.game:page?solo:null
 useEffect(()=>{
  const old=heard.current
  heard.current=game
  if(!old||!game)return
  if(game.phase==='end'&&old.phase==='play')sound.play(game.winners.includes(s?.me??0)?'victory':'loss')
  else if(old.day!==game.day)sound.play('match')
 },[game?.match,game?.day,game?.phase])
 function persist(g){
  store(g)
  try{localStorage.setItem('park-v1-'+g.mode,JSON.stringify(g));warn('')}
  catch{warn('Trình duyệt không lưu được tiến trình.')}
 }
 function begin(){
  sound.prepare()
  if(mode>=3)return lobby(true)
  if(!solo)persist(start(1,mode,0,1,opening))
  choosePage(true)
 }
 const alert=error&&<p role="alert">{error}</p>
 const keyRef=useRef()
 useEffect(()=>{
  if(!game||game.phase==='end')return
  const onKey=e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,dialog')||document.querySelector('dialog[open]'))return
   const k=keyRef.current
   if(!k||k.locked)return
   if(e.key==='Enter'){e.preventDefault();k.move('open')}
   else if(e.code==='KeyF'&&k.b&&k.b.health<100&&k.can(cost(k.b,'fix'))){e.preventDefault();k.move('fix')}
   else if(e.code==='KeyU'&&k.b&&k.b.lv<3&&k.can(cost(k.b,'upgrade'))){e.preventDefault();k.move('upgrade')}
  }
  window.addEventListener('keydown',onKey)
  return()=>window.removeEventListener('keydown',onKey)
 },[Boolean(game),game?.phase])
  if(!s&&!page&&!online)return <StartScreen path={path} start={begin} label={solo?'Tiếp tục · Ngày '+solo.day:'▶ Bắt đầu chơi'}>
 <Choices title="Chế độ" columns={2} value={mode} onChange={v=>{choose(v);store(load(v))}} options={modes.map((v,i)=>[i,v,i<3?'1 người':'Online · 2–4 người'])}/>
 {mode<3&&<Choices title={solo?'Mùa khi chơi từ đầu':'Mùa mở cửa'} columns={4} value={opening} onChange={open} options={seasons.map(([icon,name],i)=>[i,icon+' '+name[4].toUpperCase()+name.slice(5)])}/>}
 <p>{goals[mode]}</p>
 {solo&&<button onClick={async()=>{if(await askUser('Xóa tiến trình chế độ này và xây lại từ đầu?')){persist(start(1,mode,0,1,opening));choosePage(true)}}}>Chơi từ đầu</button>}
 </StartScreen>
 if(!s&&online)return <main className="parkGame"><h2>{modes[mode]} · Công viên giải trí</h2>
 <FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 async function leave(){
  if(!s||s.me<0)return menu()
  if(!game||game.phase==='end'||await askUser('Rời phòng giữa trận sẽ tính thua. Tiếp tục?'))send('leave')
 }
 const exit=<ModeButton disabled={busy} onClick={leave}>{s?'Rời phòng':'⚙ Lưu và thoát'}</ModeButton>
 if(s&&!game)return <main className="parkGame"><h2>Phòng {s.code}</h2>{alert}
 <Invite code={s.code} path={path} people={s.names} host={s.host} me={s.me} size={4} busy={busy} change={s.me===s.host?v=>send('configure',v):undefined}
  rules={[['Cách chơi',s.mode,[3,4].map(i=>[i,modes[i]]),'mode']]} note={goals[s.mode]}/>
 {s.me===s.host?<button className="primary" disabled={busy||s.names.length<2} onClick={()=>send('start')}>Mở công viên</button>:<p>Đợi chủ phòng mở công viên</p>}
 {exit}</main>
 const g=game,me=s?.me??0,j=owner(g,Math.max(0,me)),p=g.parks[j],b=p.lots[slot]
 const free=g.mode===1,ended=g.phase==='end',locked=ended||me<0||busy||g.ready[me]
 const f=forecast(g,p),r=p.report
 const can=n=>!locked&&(free||p.cash>=n)
 const broken=p.lots.flatMap((v,i)=>v&&v.health<100?[i]:[])
 const fixAllCost=broken.reduce((sum,i)=>sum+cost(p.lots[i],'fix'),0)
 function move(op,id,targetSlot=slot){
  if(locked)return
  const d={op,slot:targetSlot,id,match:g.match,rev:g.rev[j],day:g.day}
  if(op!=='open')sound.play(op==='build'?'shield':'flip')
  if(s)return send('move',d)
  const next=structuredClone(g)
  if(act(next,0,d))persist(next)
 }
 async function fixAll(){
  if(locked||!broken.length||!can(fixAllCost))return
  sound.play('flip')
  if(!s){
   const next=structuredClone(g)
   for(const i of broken)act(next,0,{op:'fix',slot:i,match:next.match,rev:next.rev[0],day:next.day})
   persist(next);return
  }
  let rev=g.rev[j]
  for(const i of broken){
   await send('move',{op:'fix',slot:i,match:g.match,rev:rev++,day:g.day})
  }
 }
 keyRef.current={locked,b,can,move}
return <main className="parkGame">
 <div className="parkBar"><b>{modes[g.mode]} · Ngày {g.day}{limits[g.mode]?'/'+limits[g.mode]:''}</b>
 <b>🪙 {free?'∞':p.cash}</b><b>👥 {p.total}</b><b>😊 {p.rating}%</b><SoundButton sound={sound}/></div>
 <div className="parkMission">{goals[g.mode]} {g.mode===0&&' · '+count(p)+'/5 loại'} {s&&!ended&&' · ⏳ '+Math.max(0,Math.ceil((g.until-s.now)/1000))+'s'}</div>
 {alert}
 {ended&&<section className="parkFinal">
 <h2>{g.mode===4?'🏆 '+g.winners.map(i=>s.names[i]).join(' & ')+' chiến thắng!':g.winners.length?'🏆 Hoàn thành mục tiêu!':'Chưa đạt mục tiêu'}</h2>
 <p>{p.total} khách · {p.rating}% hài lòng · {score(p)} điểm</p>
 {(!s||me===s.host)&&<button className="primary" onClick={()=>{select(0);s?send('start'):persist(start(1,g.mode,0,1,g.season??0))}}>Chơi lại</button>}
 </section>}
 {s&&<div className="parkList">{s.names.map((name,i)=><span key={i}>{name}{i===me?' (bạn)':''} {g.mode===4?score(g.parks[i])+'đ':''} {g.ready[i]?'✓':''}</span>)}</div>}
 <div className="parkLayout"><div>
 <div className={'parkGround weather'+event(g)}>
 <div className="parkSky"><span>🎈</span><b>{seasons[season(g)]?seasons[season(g)][0]+' '+seasons[season(g)][1]+' · ':''}{events[event(g)]}</b><span>☁</span></div>
 <div className="parkLots">
 {p.lots.map((v,i)=><button key={i} aria-label={'Ô '+(i+1)+' '+(v?catalog[v.id][0]:i>=p.area?'chưa mở':'đất trống')} aria-pressed={slot===i} disabled={i>=p.area} onClick={()=>select(i)}>
 {v?<><Ride id={v.id}/><small>{v.health?'★'+v.lv:'🔧 Hỏng'}</small><span className="parkHp"><b style={{width:v.health+'%',background:v.health<35?'#e23d4d':v.health<70?'#f0a92b':'#2fae6c'}}/></span></>:i>=p.area?'🔒':'＋'}</button>)}
 {Array.from({length:Math.min(18,Math.ceil((r?.visitors||0)/9))},(_,i)=><i key={i} style={{top:i%2?'66%':'32%',color:['#ff5656','#3a7eef','#a552ce','#0b9476'][i%4],animationDelay:-i*1.71+'s',animationDuration:7+i%5+'s'}}/>)}
 </div>
 <div className="parkGate">✦　CÔNG VIÊN NẮNG MAI　✦</div>
 </div>
 {r&&<div className="parkReport"><b>Ngày {ended?g.day:g.day-1} · {r.visitors} lượt khách · Lãi {r.profit} xu</b><br/>Vé +{r.tickets} · Quầy +{r.food}{r.gift?' · Khách đặc biệt +'+r.gift:''} · Chi phí −{r.upkeep}</div>}
 {!ended&&<div className="parkOps">
 <label><span style={{whiteSpace:'nowrap'}}>Vé</span> <input type="range" min="4" max="20" value={p.price} disabled={locked} onChange={e=>move('price',+e.target.value)}/> {p.price} xu</label>
 <label>Nhân viên <button disabled={locked||p.staff<=1} onClick={()=>move('staff',p.staff-1)}>−</button> {p.staff} <button disabled={locked||p.staff>=10} onClick={()=>move('staff',p.staff+1)}>+</button></label>
 <button disabled={!can(90)||p.promo} onClick={()=>move('promo')}>{p.promo?'Đã quảng cáo':'Quảng cáo · 90'}</button>
 {broken.length>0&&<button disabled={!can(fixAllCost)} onClick={fixAll}>🔧 Bảo trì tất cả ({broken.length}) · {fixAllCost}</button>}
 {p.area<12&&<button disabled={!can(700)} onClick={()=>move('expand')}>Mở 4 ô · 700</button>}
 {!free&&p.cash<200&&<button disabled={locked||p.aid===g.day} onClick={()=>move('aid')}>{p.aid===g.day?'Đã nhận cứu trợ hôm nay':'Cứu trợ lên 250 xu · −20% hài lòng'}</button>}
 </div>}
 </div>
 {!ended&&<div className="parkPanel">
 <div className="parkForecast"><b>Dự báo · {f.visitors}/{f.demand} khách</b>
 <small>Sức chứa {f.capacity} · Hài lòng {f.rating}% · Lãi {f.profit} xu{f.synergy>0?' · ✨ Cộng hưởng ×'+f.synergy:''}</small>
 <button className="primary" disabled={locked} onClick={()=>move('open')}>{me<0?'Đang xem':g.ready[me]?'Đợi người chơi khác':s?'Chốt ngày':'Mở cửa đón khách'} <kbd>Enter</kbd></button>
 </div>
 {seasons[season(g)]&&<p className="parkToday">{seasons[season(g)][0]} Khách thích {seasons[season(g)][2].map(i=>catalog[i][0]).join(', ')}{guest(g)?' · '+guest(g)[0]+' '+guest(g)[1]+' tìm '+catalog[guest(g)[2]][0]+(f.gift?' ✓':'')+', thưởng '+guest(g)[3]+' xu':''}</p>}
 {!f.capacity&&<p>Xây hoặc sửa trò chơi để đón khách.</p>}
 <h3>Ô {slot+1} · {b?catalog[b.id][0]:'Chọn công trình'}</h3>
 {b?<div className="parkDetails"><Ride id={b.id}/><b>Cấp {b.lv}/3 · Độ bền {b.health}%</b>
 <button disabled={b.lv>=3||!can(cost(b,'upgrade'))} onClick={()=>move('upgrade')}>{b.lv===3?'Đã đạt tối đa':'Nâng cấp · '+cost(b,'upgrade')+' [U]'}</button>
 <button disabled={b.health===100||!can(cost(b,'fix'))} onClick={()=>move('fix')}>Bảo trì · {cost(b,'fix')} [F]</button>
 <button disabled={locked} onClick={async()=>{if(await askUser('Tháo '+catalog[b.id][0]+' ở ô '+(slot+1)+'?'))move('remove')}}>Tháo dỡ · +{free?0:cost(b,'remove')}</button>
 <small>Chọn ô trống trên bản đồ để xây tiếp.</small></div>:
 <div className="parkShop">{catalog.map(([name,price,a,c,sales],i)=><button key={i} disabled={!can(price)} onClick={()=>move('build',i)}>
 <Ride id={i}/><b>{name}</b><small>{price} xu · {c?c+' chỗ':sales?'+'+sales+'/khách':'+6% vui'}</small></button>)}</div>}
 </div>}
 </div>
 {exit}
 </main>
}
