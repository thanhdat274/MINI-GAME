import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import match from '../memory/audio/match.mp3'
import fire from '../ship/audio/fire.wav'
import hit from '../ship/audio/hit.wav'
import sunk from '../ship/audio/sunk.wav'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import draw from '../caro/audio/draw.mp3'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {modes,goals,ships,monsters,ports,portPrice,islands,weather,storm,radius,ring,chestsFor,roundsFor,trade,port,side,start,advance,input} from './rules.mjs'
import {createView} from './scene.mjs'
import './pirate.css'

const path='hai-tac-san-kho-bau'
const bindings={KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2,KeyW:4,ArrowUp:4,KeyS:8,ArrowDown:8,KeyQ:64,KeyE:32,Space:16}
const files={match,fire,hit,sunk,victory,loss,draw}
const roundList=[[1,'1 hiệp'],[3,'3 hiệp · Thắng 2'],[5,'5 hiệp · Thắng 3']]
const fresh=()=>({gold:0,level:0,kills:0,chests:0,victories:[],journeys:{}})
function load(key){
 try{return JSON.parse(localStorage.getItem(key))||fresh()}catch{return fresh()}
}
function Settings({values,set,online=false}){
 const {mode,size,map}=values
 const sizes=mode===3?[4,6,10,20]:[2,4,6,10,20]
 return <>
 <Choices title="Chế độ" columns={2} options={(online?[2,3,4,5]:[0,1,2,3,4,5,6]).map(i=>[i,modes[i]])} value={mode} onChange={m=>set({mode:m,size:m===3&&size===2?4:size})}/>
 <p>{goals[mode]}</p>
 {mode===5&&<Choices title="Quái vật" options={monsters.map((x,i)=>[i,x])} value={map} onChange={map=>set({map})}/>}
 {roundsFor(mode)&&<Choices title="Số hiệp" options={roundList} value={values.rounds} onChange={rounds=>set({rounds})}/>}
 {mode>=2&&mode<=5&&<Choices title="Số tàu · Máy bù chỗ trống" options={sizes.map(v=>[v,mode===3?v/2+'v'+v/2:String(v)])} value={size} onChange={size=>set({size})}/>}
 </>
}
function Fleet({value,select}){
 return <Choices title="Chiến hạm · Tốc độ / Máu / Pháo" options={ships.map(([v,a,b,c],i)=>[i,v,a+' / '+b+' / '+c])} value={value} onChange={select}/>
}
function Radar({s}){
 const v=storm(s)
 return <svg className="pirateRadar" viewBox="-4 -4 188 188" aria-label="Hải đồ">
 <rect x="-4" y="-4" width="188" height="188" fill="#103557"/>
 {islands.map(q=><circle key={q.x} cx={q.x} cy={q.y} r={q.r} fill="#87ae77"/>)}
 {ports.map(q=><text key={q.x} x={q.x-6} y={q.y+5} fontSize="16" fontWeight="bold" fill="white">{q.name}</text>)}
 {s.mode===2&&<circle cx="90" cy="90" r={radius(s)} stroke="#ff9468" fill="none" strokeWidth="3"/>}
 <circle cx={v.x} cy={v.y} r="10" fill="#c3d2ef88"/>
 {s.loot.map((q,i)=><rect key={i} x={q.x-2} y={q.y-2} width="5" height="5" fill="#ffe343"/>)}
 {s.boss&&<circle cx={s.boss.x} cy={s.boss.y} r="9" fill="#ef68ff"/>}
 {s.players.map(q=>q.hp>0&&<circle key={q.i} cx={q.x} cy={q.y} r={q.i===s.me?6:4} stroke="white" fill={q.i===s.me?'#ffa914':side(s,s.me)===side(s,q.i)?'#32ffe4':'#ff4035'}/>)}
 <text x="84" y="12" fill="white" fontSize="15">N</text>
 </svg>
}
function Stage({game,clock,change,onPause}){
 const canvas=useRef(),[fail,setFail]=useState(false)
 const pauseRef=useRef(onPause);pauseRef.current=onPause
 useEffect(()=>{
  let view,frame
  try{view=createView(canvas.current)}catch{setFail(true);return}
  let source,preview
  function render(){
   const g=game.current
   if(!g?.players)return
   const now=clock()
   if(g!==source){preview=structuredClone(g);source=g}
   if(g.code)advance(preview,Math.min(now,g.at+300))
   view.paint(g.code?preview:g,now)
   if(g.phase==='play')frame=requestAnimationFrame(render)
  }
  render()
  function press(e){
   if(e.target.closest('input,dialog,textarea')||game.current?.phase!=='play')return
   if(e.type==='keydown'&&!e.repeat&&(e.code==='KeyP'||e.code==='Escape')&&!game.current?.code){
    e.preventDefault();pauseRef.current?.();return
   }
   const bit=bindings[e.code]
   if(!bit)return
   e.preventDefault()
   if(!e.repeat)change(bit,e.type==='keydown'?bit:0)
  }
  const reset=()=>change(127,0)
  window.addEventListener('keydown',press);window.addEventListener('keyup',press);window.addEventListener('blur',reset)
  return ()=>{
   cancelAnimationFrame(frame);view.dispose()
   window.removeEventListener('keydown',press);window.removeEventListener('keyup',press);window.removeEventListener('blur',reset)
  }
 },[])
 return fail?<p role="alert">Cần trình duyệt hỗ trợ WebGL 2 để mở biển 3D.</p>:<canvas ref={canvas} aria-label="Đại dương 3D"/>
}
function Pad({change,p,t}){
 const [pos,set]=useState([0,0])
 function steer(e){
  const el=e.currentTarget
  if(e.type==='pointerdown')el.setPointerCapture(e.pointerId)
  if(!el.hasPointerCapture(e.pointerId))return
  const b=el.getBoundingClientRect()
  const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
  const len=Math.hypot(x,y),d=Math.max(1,len/28)
  set([x/d,y/d])
  change(15,len<6?0:(Math.abs(x)>len*.38?(x>0?2:1):0)|(Math.abs(y)>len*.38?(y>0?8:4):0))
 }
 return <div className="piratePad">
 <div className="pirateStick" aria-label="Cần di chuyển" onPointerDown={steer} onPointerMove={steer} onLostPointerCapture={()=>{set([0,0]);change(15,0)}}>
 <span style={{transform:'translate('+pos[0]+'px,'+pos[1]+'px)'}}/></div>
 <div className="pirateFire">{[16,32,64].map((k,i)=>{
 const left=[p.fire,p.special,p.mine][i]-t
 return <button key={k} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);change(k,k)}} onLostPointerCapture={()=>change(k,0)}>{['Pháo','Nổ','Mìn'][i]}{left>0?' '+Math.ceil(left/20)+'s':''}</button>
 })}</div>
 </div>
}
export default function Pirates({player}){
 const profileKey='pirates:v1:'+player.type+':'+player.name
 const sound=useGameSounds('pirates:sound',files),audio=useRef(sound),heard=useRef(null)
 audio.current=sound
 const [code,room]=useState(()=>startCode('pirates'))
 const [page,go]=useState(code?'enter':'menu'),[kind,choose]=useState('solo')
 const [config,setup]=useState({mode:0,map:0,size:4,ship:0,rounds:3})
 const [profile,save]=useState(()=>load(profileKey)),bank=useRef(profile),last=useRef(-1)
 function write(data){
  bank.current=data;save(data)
  try{localStorage.setItem(profileKey,JSON.stringify(data))}catch{warn('Không lưu được tiến trình trên máy.')}
 }
 function deposit(g,finish=false){
  const p=g.players[0],b=bank.current,journeys={...b.journeys}
  const won=finish&&g.winner===side(g,0)
  const gold=b.gold+p.gold+(won?50:0),sunk=p.kills+(p.sunk||0),taken=p.chests+(p.taken||0),kills=b.kills+sunk-(g.paidKills||0),chests=b.chests+taken-(g.paidChests||0)
  p.gold=0;g.paidKills=sunk;g.paidChests=taken
  if(g.mode===0||g.mode===6){
   if(finish)delete journeys[g.mode]
   else journeys[g.mode]=structuredClone(g)
  }
  write({...b,gold,kills,chests,journeys,victories:won?[...new Set([...b.victories,g.mode])]:b.victories})
 }
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false),[paused,setPaused]=useState(false)
 const game=useRef(null),offset=useRef(0),seq=useRef(0),pending=useRef(false),request=useRef(),held=useRef(0),pausedAt=useRef(0),pausedRef=useRef(false)
 pausedRef.current=paused
 const clock=()=>Date.now()+offset.current
 function togglePause(force){
  const g=game.current
  if(!g||g.code||g.phase!=='play')return
  const next=typeof force==='boolean'?force:!pausedRef.current
  if(next===pausedRef.current)return
  if(next){pausedAt.current=Date.now();held.current=0}
  else if(pausedAt.current){
   const delta=Date.now()-pausedAt.current
   g.at+=delta;g.begin+=delta;pausedAt.current=0
  }
  pausedRef.current=next;setPaused(next)
 }
 function menu(){
  if(game.current?.phase==='play'&&!game.current.code)deposit(game.current)
  seq.current++;game.current=null;held.current=0;pausedAt.current=0;pausedRef.current=false;setPaused(false);set(null);go('menu');wait(false);pending.current=false
  holdSeat('pirates','');room('');warn('')
  if(location.search.includes('phong='))history.replaceState(null,'','/'+path)
 }
 // So với lần trước để phát tiếng bắn, trúng đạn, nhặt rương và kết quả của tàu mình.
 function listen(g){
  const p=g.players?.[g.me],old=heard.current
  heard.current=p?{from:g.from,round:g.round,fired:p.fired,hurt:p.hurt,kills:p.kills,chests:p.chests,phase:g.phase}:null
  const play=audio.current.play
  if(p&&old?.from===g.from&&old.round<g.round)return play(g.last===-1?'draw':g.last===side(g,g.me)?'victory':'loss')
  if(!p||old?.from!==g.from||old.round!==g.round||old.phase!=='play')return
  if(g.phase==='end')return play(g.winner===-1?'draw':g.winner===side(g,g.me)?'victory':'loss')
  if(p.kills>old.kills)play('sunk')
  if(p.chests>old.chests)play('match')
  if(p.hurt!==old.hurt)play('hit')
  if(p.fired!==old.fired)play('fire')
 }
 function update(g){
  listen(g)
  if(g.match!==game.current?.match)held.current=0
  if(!g.code&&g.phase==='end'&&game.current?.paidEnd!==true){g.paidEnd=true;deposit(g,true)}
  game.current=g;set({...g})
 }
 function local(){
  const {mode,map,ship,rounds}=config,size=mode===6?1:mode===0?4:mode===1?2:config.size
  const ids=Array.from({length:size},(_,i)=>i)
  offset.current=0;held.current=0;last.current=-1;game.current=null;pausedAt.current=0;pausedRef.current=false;setPaused(false)
  const prev=profile.journeys[mode]
  const g=prev?structuredClone(prev):{...start(size,mode,map,ids.slice(1),Date.now(),1,[ship],profile.level,rounds),me:0,host:0,names:ids.map(i=>i?'Máy '+i:'Bạn')}
  if(prev){
   g.at=Date.now();g.begin=g.at
   const p=g.players[0],delta=profile.level-(g.level||0)
   p.keys=0;p.speed+=delta*.35;p.max+=delta*10;p.damage+=delta*2
   if(p.hp)p.hp+=delta*10
   g.level=profile.level
  }
  if(mode===6&&g.players[0].gold<30){
   const amount=Math.min(30,profile.gold)
   g.players[0].gold+=amount;write({...profile,gold:profile.gold-amount})
  }
  update(g)
 }
 async function send(op,patch={}){
  if(pending.current)return
  const g=game.current,id=++seq.current
  if(op!=='sync'){pending.current=true;wait(true)}
  try{
   const data={code,ship:config.ship,mode:g?.mode??config.mode,map:g?.map??config.map,size:g?.size??config.size,rounds:g?.rounds??config.rounds,match:g?.match,keys:held.current,...patch}
   const r=op==='quick'?await joinAny('pirates',data):await post('pirates/'+op,data)
   if(id!==seq.current)return
   if(r.left)return menu()
   if(!g){room(r.code);holdSeat('pirates',r.code);history.replaceState(null,'','/'+path+'?phong='+r.code)}
   offset.current=r.now-Date.now();update(r);warn('')
  }catch(e){
   if(id!==seq.current)return
   if(!g||[403,404].includes(e.status)){menu();go('online')}
   warn(errorText(e))
  }finally{if(id===seq.current){pending.current=false;wait(false)}}
 }
 request.current=send
 function change(mask,value){
  const g=game.current
  if(!g||g.phase!=='play')return
  const k=(held.current&~mask)|value
  if(k===held.current)return
  held.current=k
  input(g,g.me,k)
  if(g.code)request.current('sync')
 }
 useEffect(()=>{if(page==='enter'&&!game.current)send('join')},[page])
 useEffect(()=>{
  if(!s)return
  if(!s.code){
   if(s.phase!=='play')return
   const hide=()=>{if(document.hidden)togglePause(true)}
   document.addEventListener('visibilitychange',hide)
   const timer=setInterval(()=>{
    const g=game.current
    if(!g)return
    if(pausedRef.current||document.querySelector('dialog[open]')){g.at=Math.max(g.at,clock());return}
    input(g,0,held.current)
    advance(g,clock());update(g)
    if(g.phase==='play'&&[0,6].includes(g.mode)&&Math.floor(g.tick/60)!==last.current){
     last.current=Math.floor(g.tick/60)
     write({...bank.current,journeys:{...bank.current.journeys,[g.mode]:structuredClone(g)}})
    }
   },50)
   return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hide)}
  }
  let stop=false,t
  async function poll(){
   await request.current('sync')
   if(!stop)t=setTimeout(poll,s.phase==='play'?145:900)
  }
  t=setTimeout(poll,150)
  return ()=>{stop=true;clearTimeout(t)}
 },[s?.code,s?.phase])
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="pirateGame"><h2>Hải tặc săn kho báu 3D</h2>
 <FindRoom code={code} type={room} busy={busy} request={send} back={menu}>{error&&<p role="alert">{error}</p>}</FindRoom></main>
 if(!s)return <StartScreen path={path} start={()=>{sound.prepare();kind==='online'?go('online'):local()}}>
 <Choices title="Cách chơi" value={kind} onChange={v=>{choose(v);if(v==='online'&&![2,3,4,5].includes(config.mode))setup({...config,mode:2})}} options={[['solo','Chơi riêng'],['online','Online · 2–20']]}/>
 <Settings values={config} online={kind==='online'} set={patch=>setup({...config,...patch})}/>
 {profile.journeys[config.mode]?<p>⚓ Tiếp tục chuyến đi · {ships[profile.journeys[config.mode].players[0].type][0]}
 <button className="mode-switch" onClick={async()=>{
  if(await askUser('Kết thúc chuyến đang lưu để chọn tàu khác? Vàng sẽ được chuyển về xưởng, hàng trên tàu sẽ mất.'))deposit(structuredClone(profile.journeys[config.mode]),true)
 }}>Đổi tàu</button></p>:<Fleet value={config.ship} select={ship=>setup({...config,ship})}/>}
 {kind==='solo'&&<section className="pirateDock">
 <b>🪙 {profile.gold} vàng · Xưởng tàu {profile.level}/5</b>
 <button disabled={profile.level>=5||profile.gold<50} onClick={()=>write({...profile,gold:profile.gold-50,level:profile.level+1})}>Nâng cấp · 50 vàng</button>
 <small>Mỗi cấp thêm 10 máu, 2 sát thương và 0,35 tốc độ khi chơi riêng.</small>
 <details><summary>🏅 Thành tích · {profile.chests} rương · {profile.kills} mạng</summary>
 {[[profile.chests>=5,'Thợ săn · 5 rương'],[profile.kills>=3,'Pháo thủ · 3 mạng'],[profile.victories.includes(5),'Khắc tinh quái vật'],[profile.victories.includes(0),'Nhà thám hiểm'],[profile.level===5,'Hạm trưởng']].map(([done,v])=><p key={v}>{done?'🏅':'🔒'} {v}</p>)}</details>
 </section>}
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {phase,names,host,me,winner,tick,mode}=s
 const p=s.players?.[me],q=p&&port(p),remaining=Math.ceil((s.begin-clock())/1000)
 const mission=mode===0&&p?(p.chests<3?'Tìm rương vàng · '+p.chests+'/3':!p.kills?'Dùng pháo hạ một tàu đỏ':'Trở về cảng A nhận 50 vàng'):goals[mode]
 const result=winner===-1?'Hòa trận':winner===99?'Quái vật trụ vững':winner===side(s,me)?'🏆 Chiến thắng!':'Trận đấu kết thúc'
 return <main className="pirateGame">
 {error&&<p role="alert">{error}</p>}
 {phase==='lobby'?<>
 <h2>Phòng {s.code}</h2>
 <Invite code={s.code} path={path} people={names.map((name,i)=>({name,tag:(mode===3?i%2?'Đội đỏ · ':'Đội xanh · ':'')+ships[s.fleet[i]][0]}))} host={host} me={me} size={s.size} busy={busy}
  change={host===me?v=>send('configure',v.mode===3&&s.size===2?{...v,size:4}:v):undefined}
  rules={[['Chế độ',mode,[2,3,4,5].map(i=>[i,modes[i]]),'mode'],mode===5&&['Quái vật',s.map,monsters.map((v,i)=>[i,v]),'map'],
   ['Số tàu',s.size,(mode===3?[4,6,10,20]:[2,4,6,10,20]).filter(v=>v>=names.length).map(v=>[v,mode===3?v/2+'v'+v/2:v+' tàu']),'size'],mode===2?['Vùng biển',({92:'Hẹp',108:'Vừa',126:'Rộng'})[ring(s.size)]+' · theo số tàu']:mode!==5&&['Rương trên biển',chestsFor(s.size)+' rương · theo số tàu'],roundsFor(mode)&&['Số hiệp',s.rounds||1,roundList,'rounds']]} note={goals[mode]+'. Máy bù chỗ trống.'}/>
 <Fleet value={s.fleet[me]} select={ship=>send('pick',{ship})}/>
 {host===me?
 <button className="primary" disabled={names.length<2||busy} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
 </>:<div className="pirateLayout">
 <div className="pirateMain">
 <div className="pirateHud"><b>♥ {p.hp}/{p.max}</b><b>🪙 {p.gold}</b><b>📦 {p.chests}</b><b>⚔ {p.kills}</b>
 <b>{mode===3?s.score.join(' : '):mode===2?'⛵ '+s.players.filter(v=>v.hp).length:['Nắng','Bão','Sương'][weather(s)]}</b>
 {!!s.limit&&<b>{Math.ceil((s.limit-tick)/20)}s</b>}{!s.code&&phase==='play'&&<button type="button" aria-label="Tạm dừng" onClick={()=>togglePause()}>{paused?'▶':'⏸'}</button>}<SoundButton sound={sound}/></div>
 <div className="pirateStage">
 <Stage key={s.from||s.begin} {...{game,clock,change}} onPause={()=>togglePause()}/>
 <Radar s={s}/>
 <div className="pirateCompass"><span style={{transform:'rotate('+p.a+'rad)'}}>➤</span></div>
 {tick-p.found<24&&<div className="pirateFound">+15 vàng</div>}
 {s.boss&&<div className="pirateBoss">{monsters[s.map]}<progress max={s.boss.max} value={s.boss.hp}/></div>}
 {phase==='play'&&!p.dead&&!paused&&<Pad {...{change,p,t:tick}}/>}
 {paused&&phase==='play'&&<div className="piratePause"><h2>Tạm dừng</h2><button type="button" className="primary" onClick={()=>togglePause(false)}>▶ Tiếp tục</button></div>}
 {phase==='play'&&!paused&&(remaining>0||!!p.dead)&&<strong>{remaining>0?(s.round>1?'Hiệp '+s.round+' · ':'')+remaining:mode===2?'Tàu đã chìm':'Hồi sinh · '+Math.ceil((p.dead-tick)/20)+'s'}</strong>}
 {phase==='end'&&<strong>{result}</strong>}
 </div>
 <div className="pirateGoal">{modes[mode]} · {s.rounds>1?'Hiệp '+s.round+'/'+s.rounds+' · '+(mode===3?(s.wins[0]||0)+' : '+(s.wins[1]||0):'Bạn thắng '+(s.wins[side(s,me)]||0))+' · ':''}{mission}</div>
 {phase==='end'?(host===me?<button className="primary" onClick={()=>s.code?send('start'):local()}>Chơi lại</button>:<p>Chờ chủ phòng mở trận mới.</p>):<small className="keys-only">WASD / mũi tên lái tàu · Space bắn tự ngắm · E đạn nổ · Q mìn{!s.code?' · P/Esc tạm dừng':''}</small>}
 </div>
 <aside className="pirateSide">
 {mode===6&&<div className="pirateMarket">
 <b>Hàng {p.cargo}/8 · A {portPrice(s,0)} / B {portPrice(s,1)} / C {portPrice(s,2)} vàng</b>
 {q?<div>Cảng {q.name} ({portPrice(s,ports.indexOf(q))}v) {['Mua','Bán','Sửa · 8'].map((v,i)=><button key={v} disabled={!!p.dead||[p.gold<portPrice(s,ports.indexOf(q))||p.cargo>=8,!p.cargo,p.gold<8||p.hp===p.max][i]} onClick={()=>trade(game.current,['buy','sell','repair'][i])}>{v}</button>)}</div>:<small>Giá cảng biến động theo chu kỳ · Áp sát A, B, C để giao thương.</small>}
 </div>}
 <div className={'pirateTeams'+(s.players.length>8?' many':'')}>{s.players.slice().sort((a,b)=>mode===4?b.chests-a.chests:b.kills-a.kills).map(v=><section key={v.i} style={{borderLeftColor:v.i===me?'gold':side(s,v.i)===side(s,me)?'cyan':'salmon'}}>{v.i===me?'★ ':''}{names[v.i]} · ♥ {v.hp} · ⚔ {v.kills}{s.rounds>1&&mode!==4?'':' · 📦 '+v.chests}{s.rounds>1&&mode!==3?' · 🏆 '+(s.wins[v.i]||0):''}</section>)}</div>
 <ModeButton onClick={async()=>{if(phase!=='play'||!s.code&&[0,6].includes(mode)||await askUser(s.code?'Rời trận đấu?':'Bỏ trận đang chơi? Vàng đã nhặt vẫn được giữ.'))s.code?send('leave'):menu()}}>{s.code?'Rời phòng':[0,6].includes(mode)?'Lưu và thoát':'⚙ Đổi chế độ'}</ModeButton>
 </aside>
 </div>}
 {phase==='lobby'&&<ModeButton onClick={async()=>{s.code?send('leave'):menu()}}>{s.code?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>}
 </main>
}
