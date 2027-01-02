import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import {read,save} from '../../storage'
import {askUser} from '../../ask'
import {finishGame} from '../../results'
import {holdSeat,joinAny,startCode} from '../../rooms'
import StartScreen,{Choices} from '../../StartScreen'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {post,errorText} from '../../site'
import {pace} from '../../pace'
import {later,retryDelay} from '../../later'
import {roomLoop} from '../../live3d.mjs'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {tracks,cars,items,lapOf,lapsOf,advance,order,placing,cupTable,race,trial,track,OWN,setOwn,trackOf} from './rules.mjs'
import {decode,encode,lay,readDraft,sample,empty as blank,toMap} from './own.mjs'
import Maker from './Maker.jsx'
import {Share} from '../../ui/Maker'
import {shareLink} from '../../shareLink'
import {scene} from './scene'
import {fallback} from './fallback'
import Cover from './Cover'
import './race.css'

const files={flip,match,miss,win}
const binds={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',Space:'drift',ShiftLeft:'boost',ShiftRight:'boost',KeyN:'boost',KeyE:'item'}
const neutral=()=>({left:false,right:false,drift:false,brake:false,item:false,boost:false})
const readKeys=k=>({dir:Number(k.right)-Number(k.left),drift:k.drift,brake:k.brake,item:k.item,boost:k.boost})
function mapPoint(id,d){
 const {x,z}=track(id,d)
 return [x,z]
}
const clock=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')
function MiniMap({game,seat}){
 const line=Array.from({length:110},(_,i)=>mapPoint(game.id,i*lapOf(game.id)/110).join(',')).join(' ')
 return <svg className="raceMap" viewBox="-195 -195 390 390" aria-label="Sơ đồ đường đua">
   <polygon points={line} fill="none" stroke="#ffffffab" strokeWidth="13"/>
   {game.drivers.filter(p=>!p.left).sort((a,b)=>(a.id===seat)-(b.id===seat)).map(p=>{
    const [x,y]=mapPoint(game.id,p.d)
    return <circle key={p.id} cx={x} cy={y} r={p.id===seat?22:12} fill={cars[p.car][1]} stroke={p.id===seat?'white':'#181831'} strokeWidth="6"/>
   })}
 </svg>
}
export default function Racing({player}){
 const key='mini3d:'+player.type+':'+player.name
 const [invite]=useState(()=>startCode('race'))
 const [page,set]=useState(invite?'enter':'menu'),[asked]=useState(()=>new URLSearchParams(location.search).get('duong')),[gift]=useState(()=>decode(asked)),[mode,choose]=useState(gift?'gift':'solo'),[size,stretch]=useState(4),[fresh,renew]=useState(false),[id,select]=useState(0),[skill,difficulty]=useState(2)
 const [stars,award]=useState(Number(read(key))||0),[car,pick]=useState(()=>{const n=Number(read(key+':car'));return cars[n]&&cars[n][2]<=Number(read(key))?n:0})
 const [cup,series]=useState(()=>{try{return JSON.parse(read(key+':cup'))||null}catch{return null}})
 const [room,show]=useState(null),[code,type]=useState(invite),[error,warn]=useState(''),[busy,lock]=useState(false)
 // Đường tự vẽ: bản vẽ dở lưu trên máy, chạy thử tới đích mới có link.
 const draftKey=key+':ve',[draft,draw]=useState(()=>readDraft(read(draftKey))),[from,begin]=useState(draft?'draft':'sample'),[duel,face]=useState(false)
 const edit=v=>{draw(v);save(draftKey,JSON.stringify(v))}
 const own=mode==='own'||mode==='gift',mine=gift?.code||read(draftKey+':ma')||'',lane=own?OWN:id
 const [simple,lite]=useState(false)
 const sound=useGameSounds('race:sound',files),audio=useRef(sound)
 audio.current=sound
 const [,render]=useState(0),canvas=useRef(),state=useRef(),snap=useRef(),keys=useRef(neutral()),remote=useRef([])
 const kind=useRef('solo'),paid=useRef(false),tape=useRef({list:[]})
 const fingers=useRef({})
 function releaseKey(e,k){
  if(fingers.current[k]!==e.pointerId)return
  delete fingers.current[k]
  if(k!=='item'&&k!=='boost')keys.current[k]=false
 }
 const g=state.current,online=!!room,seat=room?.seat??0,p=g?.drivers[seat]
 function menu(){
  state.current=null;snap.current=null;show(null);warn('');type('');renew(false);select(v=>v===OWN?0:v);set(kind.current==='test'?'make':'menu');kind.current='solo'
  if(mode!=='online'&&cars[car][2]>stars)pick(0)
  holdSeat('race','')
  if(location.search)history.replaceState(null,'','/dua-xe-mini-3d')
 }
 function ride(i){pick(i);save(key+':car',String(i))}
 const ghostKey=i=>key+':bong:'+(i===OWN?gift?.code:i)
 const record=i=>{try{return JSON.parse(read(ghostKey(i)))||null}catch{return null}}
 function solo(){
  kind.current=mode==='own'?'test':'trial'
  if(own)setOwn(toMap(mode==='own'?draft:gift.draft))
  const old=mode==='own'?null:record(lane)
  state.current=trial(lane,car);tape.current={old,list:[]}
  paid.current=false;set('play')
 }
 function launch(champ=false,restart=false){
  kind.current=champ?'cup':'solo'
  if(own)setOwn(toMap(gift.draft))
  const old=champ&&!restart&&ongoing?cup:null
  const config=old||{car,skill,total:size,results:[]}
  if(champ)series(config)
  state.current=race(champ?config.results.length:lane,config.car,config.skill)
  paid.current=false;set('play')
 }
 function result(game){
  if(paid.current)return
  paid.current=true
  const ranked=order(game),me=game.drivers[seat],place=ranked.indexOf(me)
  if(game.trial){
   const {old,list}=tape.current
   game.old=old?.time
   if(me.done&&(!old||me.done<old.time)){game.fresh=true;if(kind.current!=='test')save(ghostKey(game.id),JSON.stringify({time:me.done,list}))}
   if(kind.current==='test'&&me.done)save(draftKey+':ma',encode(draft,me.done))
   audio.current.play(game.fresh?'win':'match');set('end');return
  }
  const earned=me.done?(place===0?3:place<3?2:1):0
  if(!online)finishGame('race',place===0?1:-1)
  game.reward=earned
  award(stars+earned);save(key,String(stars+earned))
  if(kind.current==='cup'){
   const updated={...cup,results:[...cup.results,placing(game)]}
   save(key+':cup',JSON.stringify(updated));series(updated)
  }
  audio.current.play(place===0?'win':'match');set('end')
 }
 async function request(op,ride=car,extra={}){
  if(busy)return
  lock(true);warn('')
  try{
   const data={code,track:id,car:ride,own:mine,...extra}
   const r=op==='quick'?await joinAny('race',data):await post('race/'+op,data)
   if(op==='leave'){menu();return}
   holdSeat('race',r.code)
   if(r.own)lay(r.own)
   kind.current='online';show(r);type(r.code);select(r.track);paid.current=false
   history.replaceState(null,'','/dua-xe-mini-3d?phong='+r.code)
   state.current=r.game;remote.current=r.keys
   set(!r.game?'wait':r.game.end?'end':'play')
  }catch(e){
   if(page==='enter'){
    if(!e.status||e.status>=500||e.status===429)return false
    menu()
   }
   warn(errorText(e))
  }
  finally{lock(false)}
 }
 useEffect(()=>{
  if(page!=='enter')return
  return roomLoop(async()=>await request('join')===false?false:'done',850,null,0)
 },[page])
 useEffect(()=>{
  if(!online||busy||!['wait','play'].includes(page))return
  let timer,stop=false,failures=0
  function disconnected(){keys.current=neutral();fingers.current={}}
  window.addEventListener('offline',disconnected)
  async function poll(){
   const input=readKeys(keys.current)
   keys.current.item=false;keys.current.boost=false
   try{
    const r=await post('race/sync',{code,...input})
    if(stop)return
    failures=0
    warn(v=>v.startsWith('Đang kết nối')?'':v)
    if(r.own)lay(r.own)
    if(!r.game)show(r)
    else{
     remote.current=r.keys
     if(page==='wait'){state.current=r.game;show(r);set('play')}
     else snap.current=r.game
     if(r.game.end){state.current=r.game;result(r.game);return}
    }
   }catch(e){
    if(stop)return
    if([403,404].includes(e.status)){menu();warn(errorText(e));return}
    warn('Đang kết nối lại…')
    timer=later(poll,retryDelay(350,++failures))
    return
   }
   if(stop)return
   const sent=JSON.stringify({...input,item:false,boost:false})
   timer=page==='wait'?pace(poll,1000):pace(poll,110,300,()=>JSON.stringify(readKeys(keys.current))!==sent)
  }
  poll()
  return()=>{stop=true;timer?.();window.removeEventListener('offline',disconnected)}
 },[page,online,busy,code,seat])
 useEffect(()=>{
  if(page!=='play')return
  let world,frame,last=performance.now(),hud=0,old=p.item,spin=0
  const el=canvas.current
  if(el.getContext('webgl2',{antialias:true})||el.getContext('webgl2')){
   world=scene(el,g,seat);lite(false)
  }else{world=fallback(el,g,seat);lite(true)}
  function loop(now){
   const dt=Math.max(0,Math.min(.18,(now-last)/1000));last=now
   if(snap.current){state.current=snap.current;snap.current=null}
   const game=state.current
   if(!game)return
   const inputs=online?remote.current.map(k=>({...k,boost:false,item:false})):[]
   inputs[seat]=readKeys(keys.current)
   if(!online){keys.current.boost=false;keys.current.item=false}
   advance(game,inputs,dt)
   if(game.trial&&game.time>0){
    const {old,list}=tape.current,me=game.drivers[0],i=Math.floor(game.time*10)
    while(list.length<=i)list.push([+me.d.toFixed(1),+me.x.toFixed(1)])
    const a=old?.list[i],b=old?.list[i+1]||a,f=game.time*10-i
    game.ghost=a&&{d:a[0]+(b[0]-a[0])*f,x:a[1]+(b[1]-a[1])*f}
   }
   const car=game.drivers[seat]
   if(old===null&&car.item!==null)audio.current.play('flip')
   if(!spin&&car.spin)audio.current.play('miss')
   old=car.item;spin=car.spin
   world.draw(game)
   if(now-hud>65){render(v=>v+1);hud=now}
   if(game.end&&!online){result(game);return}
   frame=requestAnimationFrame(loop)
  }
  function keypress(e){
   if(e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return
   if((e.code==='Escape'||e.code==='KeyP')&&!online){e.preventDefault();set('pause');return}
   if(e.code==='KeyR'&&!e.repeat&&!online){e.preventDefault();if(['trial','test'].includes(kind.current))solo();else launch(kind.current==='cup');return}
   const k=binds[e.code]
   if(!k)return
   e.preventDefault()
   if(e.repeat)return
   if(e.type==='keydown'||!['item','boost'].includes(k))keys.current[k]=e.type==='keydown'
  }
  function pause(){keys.current=neutral();fingers.current={};if(!online&&!state.current?.end)set('pause')}
  function hide(){if(document.hidden)pause()}
  function onModal(e){if(e.detail?.open)pause()}
  window.addEventListener('keydown',keypress);window.addEventListener('keyup',keypress)
  window.addEventListener('blur',pause);document.addEventListener('visibilitychange',hide);window.addEventListener('choivui:modal',onModal)
  frame=requestAnimationFrame(loop)
  return()=>{
   cancelAnimationFrame(frame);world.dispose();keys.current=neutral();snap.current=null;fingers.current={}
   window.removeEventListener('keydown',keypress);window.removeEventListener('keyup',keypress)
   window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hide);window.removeEventListener('choivui:modal',onModal)
  }
 },[page,online,seat])
 const live=page==='play',exit=<ModeButton disabled={busy} onClick={async()=>{if(page==='wait'||await askUser('Rời cuộc đua đang chạy?'))request('leave')}}>Rời phòng</ModeButton>
 const rounds=cup?.total||4,ongoing=cup?.results.length<rounds,resume=mode==='cup'&&ongoing&&!fresh
 async function make(){
  if(from!=='draft'){
   if(draft&&!await askUser('Bản đang vẽ dở sẽ bị thay. Vẽ bản mới?'))return
   edit(from==='blank'?blank():sample());begin('draft')
  }
  set('make')
 }
 async function quit(){set('pause');if(kind.current==='test'||await askUser(kind.current==='cup'?'Bỏ chặng đang đua? Kết quả các chặng trước vẫn được giữ.':'Bỏ cuộc đua đang chạy?'))menu()}
 // Phòng online mở sẵn mọi xe để không ai hơn nhau nhờ số sao.
 const free=mode==='online'||page==='wait',locked=i=>!free&&stars<cars[i][2]
 const garage=<div className="entry-choices raceCars">
   <h2>Xe của bạn · {free?'Online mở mọi xe':'★ '+stars}</h2>
   <div role="group" aria-label="Xe của bạn" style={{'--columns':3}}>{cars.map(([name,paint,cost,speed,acc,grip],i)=><button type="button" key={name} disabled={busy||locked(i)} aria-pressed={car===i} onClick={()=>{ride(i);if(page==='wait')request('join',i)}}>
     <Cover paint={paint}/>{name}<small>{locked(i)?'🔒 Cần '+cost+' ★':Math.round(speed*3.6)+' km/h · ga '+acc+' · bám '+Math.round(grip*100)+'%'}</small>
   </button>)}</div>
 </div>
 const status=error&&<span role="status">{error}</span>
 if(page==='enter')return <Entering/>
 if(page==='make')return <Maker draft={draft} change={edit} leave={()=>{begin('draft');set('menu')}} test={()=>{sound.prepare();solo()}}/>
 if(page==='menu')return <StartScreen path="dua-xe-mini-3d" start={()=>{sound.prepare();warn('');if(mode==='online')set('online');else if(mode==='own')make();else if(mode==='trial'||mode==='gift'&&!duel)solo();else launch(mode==='cup',!resume)}}>
   <Choices title="Chế độ" value={mode} onChange={v=>{choose(v);select(i=>i===OWN?0:i);if(v!=='online'&&cars[car][2]>stars)pick(0)}} columns={gift?2:3} options={[...gift?[['gift','Đường bạn đố',clock(gift.time)+' là hòa']]:[],['solo','Đua đơn','với 7 máy'],['cup','Giải vô địch','4, 6 hoặc 8 chặng'],['trial','Tính giờ','Đua với bóng của bạn'],['own','Tự vẽ đường','Gửi link đố bạn'],['online','Online','2–8 người']]}/>
   {asked&&!gift&&<p className="entry-note" role="alert">Link đường đua bị hỏng hoặc thiếu. Hãy xin lại link.</p>}
   {mode==='own'&&<><Choices title="Bắt đầu từ" value={from} onChange={begin} options={[...draft?[['draft','Bản đang vẽ','Vẽ tiếp']]:[],['sample','Đường mẫu','Sửa cho nhanh'],['blank','Bảng trống','Tự vẽ hết']]}/><p className="entry-note">Vẽ xong phải tự chạy tới đích một lần thì mới có link để gửi và chọn được trong phòng online.</p></>}
   {mode==='gift'&&<><Choices title="Cách đua" value={duel} onChange={face} options={[[false,'Tính giờ','Vượt người vẽ'],[true,'Đua với máy','7 đối thủ']]}/><p className="entry-note">Người vẽ chạy hết {clock(gift.time)}. {record(OWN)?'Kỷ lục của bạn: '+clock(record(OWN).time)+'.':'Bạn nhanh hơn được không?'}</p></>}
   {mode==='cup'&&ongoing&&<Choices title="Giải đang dở" value={fresh} onChange={renew} options={[[false,'Đua tiếp','Chặng '+(cup.results.length+1)+'/'+rounds],[true,'Giải mới','Bỏ giải cũ']]}/>}
   {mode==='cup'&&!resume&&<Choices title="Độ dài giải" value={size} onChange={stretch} options={[[4,'4 chặng'],[6,'6 chặng'],[8,'8 chặng','Đủ mọi đường đua']]}/>}
   {!['cup','own','gift'].includes(mode)&&<Choices title={mode==='online'?'Đường đua khi bạn mở phòng':'Đường đua'} columns={2} value={id} onChange={select} options={[...mode==='online'&&mine?[[OWN,gift?'🎁 Đường bạn đố':'✎ Đường tự vẽ','Cả phòng cùng chạy']]:[],...tracks].map((v,i)=>v[0]===OWN?v:[i-(mode==='online'&&mine?1:0),v[0],v[1]]).map(([i,name,note])=>[i,name,mode==='trial'&&record(i)?'★ '+clock(record(i).time):note])}/>}
   {(['solo','cup'].includes(mode)||mode==='gift'&&duel)&&!resume&&<Choices title="Độ khó" value={skill} onChange={difficulty} options={[[1,'Dễ'],[2,'Vừa'],[3,'Khó']]}/>}
   {!resume&&garage}
   {status}
 </StartScreen>
 return <main className={'miniRace '+(live?'raceLive':'')} onPointerDownCapture={()=>sound.prepare()}>
   <div className="raceBar">
    {live?<><b>{g.trial?clock(Math.max(0,p.done||g.time)):'#'+(order(g).indexOf(p)+1)+'/'+g.drivers.length}</b><span>Vòng {Math.min(lapsOf(g.id),Math.max(1,Math.floor(p.d/lapOf(g.id))+1))}/{lapsOf(g.id)}</span><strong>{Math.round(p.v*3.6)} km/h</strong></>:<><h1>Đua xe mini 3D</h1><b>★ {stars}</b></>}
    <SoundButton sound={sound}/>
    {live&&online&&exit}
   {(live&&!online||page==='pause')&&<ModeButton onClick={quit}>{kind.current==='test'?'✎ Sửa đường':'⚙ Đổi chế độ'}</ModeButton>}
   {live&&!online&&<button aria-label="Tạm dừng" onClick={()=>set('pause')}>Ⅱ</button>}
   </div>
   {page==='online'&&<FindRoom code={code} type={type} busy={busy} request={request} back={menu}><b>{cars[car][0]} · {id===OWN?'Đường tự vẽ':tracks[id][0]}</b></FindRoom>}
   {page==='wait'&&<>
    <h2>Phòng chờ</h2>
    <Invite code={code} path="dua-xe-mini-3d" people={room.users.map(u=>({name:u.name,tag:cars[u.car][0]}))} me={seat} size={8} busy={busy} change={seat===0?v=>request('configure',undefined,v):undefined}
     rules={[['Đường đua',room.track,[...tracks.map((v,i)=>[i,v[0]]),...room.own||mine?[[OWN,'✎ Đường tự vẽ']]:[]],'track'],['Số vòng',lapsOf(room.track)+' vòng']]}/>
    {seat===0?<button className="primary" disabled={busy||room.users.length<2} onClick={()=>request('start')}>Xuất phát</button>:'Đang chờ chủ phòng…'}
    {garage}
    {exit}
   </>}
   {live&&<>
    <div className="raceView">
     <canvas ref={canvas} aria-label="Đường đua"/>
     <MiniMap game={g} seat={seat}/>
     {g.time<0?<b className="raceCount">{Math.ceil(-g.time)}</b>:p.done?<b className="raceCount">Đã về đích!</b>:Math.abs(p.x)>6.7?<b className="raceAlert">Sát lề · Giảm tốc</b>:p.ttl>0?<b className="raceAlert">{p.notice}</b>:p.drift&&<b className="raceAlert">Drift + Nitro</b>}
     <span className="raceClock">{Math.ceil(g.limit-Math.max(0,g.time))}s</span>
    </div>
    <div className="raceBtns">{['left','right','brake','drift','boost','item'].map((k,j)=><button key={k} disabled={!!p.done||(k==='item'&&p.item===null)||(k==='boost'&&p.nitro<25)}
      onPointerDown={e=>{
       if(fingers.current[k]!=null)return
       e.currentTarget.setPointerCapture(e.pointerId)
       fingers.current[k]=e.pointerId
       keys.current[k]=true
      }}
      onPointerUp={e=>releaseKey(e,k)} onPointerCancel={e=>releaseKey(e,k)}
      onLostPointerCapture={e=>releaseKey(e,k)}
      onClick={e=>{if(e.detail===0&&j>=4)keys.current[k]=true}}>
      {['←','→','Phanh','Drift','Nitro '+Math.floor(p.nitro),items[p.item]||'Vật phẩm'][j]}
    </button>)}</div>
    <small>{simple?'Chế độ nhẹ · ':''}Tự tăng ga · Thả drift để có Mini-Turbo<span className="keys-only"> · ← → lái · ↓ phanh · Space drift · N Nitro · E vật phẩm{!online?' · P tạm dừng · R chạy lại':''}</span></small>
   </>}
   {page==='pause'&&<><h2>Tạm dừng</h2><button className="primary" onClick={()=>set('play')}>Tiếp tục</button></>}
   {page==='end'&&<>
    <h2>{trackOf(g.id)[0]} · {g.trial?p.done?clock(p.done):'Hết giờ':'Hạng '+(order(g).indexOf(p)+1)}</h2>
    <b>{kind.current==='test'?p.done?'Mốc cho người chơi: '+clock(p.done):'Chưa tới đích, chạy lại hoặc sửa đường nhé.':g.trial&&mode==='gift'&&p.done?p.done<gift.time?'Bạn thắng người vẽ '+(gift.time-p.done).toFixed(2)+' giây!':'Người vẽ chạy '+clock(gift.time)+'. Thử lại nhé!':g.trial?g.fresh?g.old?'Nhanh hơn '+(g.old-p.done).toFixed(2)+' giây!':'Kỷ lục đầu tiên!':g.old?'Kỷ lục '+clock(g.old):'Chưa có kỷ lục':'+'+(g.reward||0)+' ★'}</b>
    {!g.trial&&<ol>{order(g).map(v=><li key={v.id}>{v.name} · {v.left?'Đã rời':v.done?v.done.toFixed(2)+'s':'Chưa về đích'}</li>)}</ol>}
    {kind.current==='test'&&p.done>0&&<Share send={()=>shareLink('Đua xe mini 3D','Đố bạn chạy đường mình vẽ nhanh hơn '+clock(p.done)+'!',location.origin+'/dua-xe-mini-3d?duong='+encode(draft,p.done))}/>}
    {g.trial&&<button className={kind.current==='test'&&p.done?'':'primary'} onClick={solo}>Chạy lại</button>}
    {kind.current==='cup'&&<>
      <h2>{ongoing?'Tổng điểm':'🏆 '+g.drivers[cupTable(cup.results)[0].id].name+' vô địch!'}</h2>
      <ol>{cupTable(cup.results).map(v=><li key={v.id}>{g.drivers[v.id].name} · {v.score} điểm</li>)}</ol>
      {ongoing&&<button className="primary" onClick={()=>launch(true)}>Chặng tiếp theo</button>}
    </>}
    {kind.current==='solo'&&<button className="primary" onClick={()=>launch()}>Đua lại</button>}
    {kind.current==='cup'&&!ongoing&&<button className="primary" onClick={()=>launch(true,true)}>Giải mới</button>}
    {online&&<button className="primary" disabled={busy} onClick={()=>request('again')}>Đua lại cùng phòng</button>}
    <ModeButton onClick={menu}>{kind.current==='test'?'✎ Sửa đường':'⚙ Đổi chế độ'}</ModeButton>
   </>}
   {status}
 </main>
}
