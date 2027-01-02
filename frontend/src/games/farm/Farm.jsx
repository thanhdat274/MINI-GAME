import {visits} from '../airport/visit.mjs'
import {decorNote} from '../furniture/decor.mjs'
import BusinessWallet from '../BusinessWallet'
import Delivery from './Delivery'
import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import StartScreen,{Choices} from '../../StartScreen'
import {crops,stock,products,buildings,feed,price,level,need,day,land,season,seasons,happening,happenings,orders,caller} from './rules.mjs'
import {Village} from './Village'
import {Orchard,Mill,Shipping,Community} from './Expansion'
import {grow,weather,cropId} from './rules.mjs'
import Cover from './Cover'
import SegmentedControl from '../../ui/SegmentedControl'
import './farm.css'

const soundFiles={flip,match,miss,win}

const game='nong-trai-vui-ve',path='/'+game
// Số là thẻ nội dung, xếp theo thứ tự hiện trên thanh.
const tabs=[[0,'Ruộng'],[1,'Chuồng'],[5,'Đơn'],[2,'Kho'],[3,'Xây'],[4,'Bạn bè'],[6,'Xưởng'],[7,'Vận tải'],[8,'Sân vườn'],[9,'Chợ'],[10,'Hội']]
function duration(s){
 const t=Math.ceil(s)
 if(t<60)return t+'s'
 if(t<3600)return Math.floor(t/60)+'p '+t%60+'s'
 return Math.floor(t/3600)+'h '+Math.floor(t%3600/60)+'p'
}
function Fields({f,owner,now,send,batch}){
 const [seed,choose]=useState(0)
 const [,name,,,,need]=crops[seed]
 const current=level(f)>=need?seed:0
 const dry=f.plots.flatMap((p,i)=>p&&!p.wet&&p.ready>now?[i]:[])
 const ripeList=owner?f.plots.flatMap((p,i)=>p&&p.ready<=now?[i]:[]):[]
 useEffect(()=>{
  if(!owner)return
  const onKey=e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,dialog'))return
   const idx=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8'].indexOf(e.code)
   if(idx>=0&&crops[idx]&&level(f)>=crops[idx][5]){e.preventDefault();choose(idx)}
  }
  window.addEventListener('keydown',onKey)
  return()=>window.removeEventListener('keydown',onKey)
 },[owner,f.xp])
 return <div className="farmFieldWrap">
 <div className="farmFieldMain">
 <Village f={f} now={now}/>
 <div className="farmLand">{f.plots.map((p,i)=>{
  const ripe=p&&p.ready<=now
  const label=!p?'Gieo':ripe?'Thu hoạch':!p.wet?'Tưới':'Đang lớn'
  const disabled=!owner&&(!p||ripe)||p&&!ripe&&p.wet
  return <button key={i} aria-label={label+' ô '+(i+1)} disabled={disabled} className={ripe?'ripe':p?.wet?'wet':''}
   onClick={()=>send(!p?'plant':ripe?'harvest':'water',i,current)}>
   <span>{!p?owner?'＋':'·':ripe?crops[p.seed][0]:p.ready-now<crops[p.seed][3]*330?'🌿':'🌱'}</span>
   <small>{!p?owner?'Gieo':'Trống':ripe?owner?'Thu hái':'Đã chín':(p.wet?crops[p.seed][0]:'💧')+duration((p.ready-now)/1000)}</small>
   {p&&!ripe&&<progress max={crops[p.seed][3]*1000} value={Math.max(0,crops[p.seed][3]*1000-p.ready+now)}/>}</button>
 })}</div>
 <div className="farmBulk">
  {dry.length>0&&<button onClick={()=>batch('water',dry)}>💧 Tưới tất cả ({dry.length})</button>}
  {owner&&f.built[3]&&<button onClick={()=>send('tractor',current)}>🚜 Gieo hàng loạt</button>}
  {owner&&f.built[4]&&ripeList.length>0&&<button onClick={()=>send('reap',0)}>🚜 Máy gặt +KN</button>}
  {ripeList.length>0&&!f.built[4]&&<button className="farmGold" onClick={()=>batch('harvest',ripeList)}>🧺 Thu tất cả ({ripeList.length})</button>}
 </div>
 </div>
 <div className="farmFieldSide">
 {owner&&<>
 <div className="farmSeeds">{crops.map(([icon,label,cost,,,lvl],i)=><button key={i} disabled={level(f)<lvl} aria-pressed={i===current} onClick={()=>choose(i)}>
 <kbd>{i+1}</kbd><span>{icon}</span>{label}<small>{level(f)<lvl?'🔒 Cấp '+lvl:cost?cost+' xu':'Miễn phí'}</small></button>)}</div>
 <p>{weather(now)} · {name} · {duration(grow(current,now,f.built[0]||happening(now)===2)*(f.green>0?.65:1)*(f.power>0?.8:1)*(1-.04*(f.wing||0))*(f.care>now?.88:1)/1000)} · Bán {price(f,cropId(current),now)} xu{f.green>0&&' · 🌱 Còn '+f.green+' lần bón phân'}{f.power>0&&' · ⚡ Còn '+f.power+' lần sưởi đèn'}{f.wing>0&&' · 🏗️ Nhà kính tầng '+f.wing}{f.tour>0&&' · ✈️ Còn '+f.tour+' lượt khách mua thêm '+visits.farm[1]+' xu'}{f.care>now&&' · 🔧 Máy cày êm +12%'}{f.decor>0&&' · '+decorNote(f,'farm')}</p></>}
 <p className="fv-hint">{owner?<>Chạm đất để gieo<span className="keys-only"> (phím 1–8 chọn hạt)</span>, chạm 💧 để tưới. Cây chín có viền vàng.</>:'Chạm ô có 💧 để tưới giúp chủ trại.'}</p>
 </div>
 </div>
}
function Animals({f,owner,now,send}){
 return <div className="farmCards">{stock.map(([icon,label,cost,sec,,item,product],i)=>{
  const pen=f.pens[i],wait=pen?.ready>now,ready=pen?.ready&&!wait
  return <article key={i}><span>{icon}</span><b>{label}</b>
  <small>{item} {product} · {duration(sec)}</small>
  {wait?<p>{duration((pen.ready-now)/1000)} nữa</p>:owner?<button onClick={()=>send(!pen?'buy':ready?'collect':'feed',i)}>
  {!pen?'Xây chuồng + mua · '+cost+' xu':ready?'Thu '+product:'Cho ăn · '+feed(f,i)+' xu'}</button>:<p>{!pen?'Chưa nuôi':ready?'Đã có sản phẩm':'Đang đói'}</p>}</article>
 })}</div>
}
function Today({now}){
 const [icon,name,hot]=seasons[season(now)],[mark,title,note]=happenings[happening(now)]
 return <div className="farmToday"><span>{icon} <b>{name}</b> · {hot.map(i=>products[i][0]).join(' ')} bán thêm 30%</span><span>{mark} <b>{title}</b> · {note}</span></div>
}
function Orders({f,now,send}){
 return <><Today now={now}/>{f.uniform>0&&<p>👖 Đồng phục mới · {f.uniform} đơn tới thêm 30% xu</p>}
 {orders(f,now).list.map((o,k)=>{
  const [face,name]=caller(o),[icon,item]=products[o.i]
  return <div className="farmRow" key={k}><div><b>{face} {name} cần {o.n} {icon} {item}</b><small>Trả {o.coins} xu · +{o.xp} kinh nghiệm · Trong kho có {f.bag[o.i]}</small></div>
  {o.done?<b>✓ Đã giao</b>:<button disabled={f.bag[o.i]<o.n} onClick={()=>send('order',k)}>Giao hàng</button>}</div>
 })}
 <p>Khách mới tới lúc 0 giờ mỗi ngày. Mùa đổi sau mỗi tuần.</p></>
}
function Market({f,now,send}){
 const total=f.bag.reduce((sum,n,i)=>sum+n*price(f,i,now),0)
 return <><Delivery f={f} send={send}/><Today now={now}/>
 {total?<button className="farmGold" onClick={()=>send('sell',-1)}>Bán tất cả · {total} xu</button>:<p>Kho trống. Hãy thu hoạch cây hoặc lấy sản phẩm từ chuồng.</p>}
 {products.map(([icon,name],i)=>f.bag[i]>0&&<div key={i} className="farmRow"><div><b>{icon} {name} × {f.bag[i]}</b><small>{price(f,i,now)} xu mỗi món{seasons[season(now)][2].includes(i)?' · Đang vào mùa':''}</small></div>
 <button disabled={!f.bag[i]} onClick={()=>send('sell',i)}>Bán {f.bag[i]*price(f,i,now)} xu</button></div>)}
 </>
}
function Build({f,send}){
 return <>
 <div className="farmRow"><div><b>🌱 Mở rộng đất</b><small>{f.plots.length}/24 ô · Mỗi lần thêm 4 ô</small></div>
 {f.plots.length<24?<button onClick={()=>send('expand')}>Mở · {land(f)} xu</button>:<b>Đã đủ</b>}</div>
 {buildings.map(([icon,label,cost,desc],i)=><div className="farmRow" key={i}><div><b>{icon} {label}</b><small>{desc}</small></div>
 {f.built[i]?<b>✓ Đã xây</b>:<button onClick={()=>send('build',i)}>Xây · {cost} xu</button>}</div>)}
 <p>Muốn nuôi thêm thú? Vào Chuồng để xây nhà cho từng loài.</p>
 </>
}
function Friends({s,visit,unlink}){
 const [entry,type]=useState(''),[copied,copy]=useState(''),[shown,show]=useState(false)
 const url=location.origin+path+'?trai='+s.code
 return <>
 <h3>Mã trại · {s.code}</h3>
 <input aria-label="Liên kết trại" readOnly value={url} onClick={e=>e.target.select()}/>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(url);copy('Đã chép liên kết')}catch{copy('Chọn và sao chép liên kết phía trên')}}}>{copied||'Sao chép liên kết'}</button>
 <p>Khách đang ghé · {s.guests.length}/7</p>
 {s.guests.length>0&&<p>{s.guests.join(' · ')}</p>}
 <p>Bạn bè có thể xem trại và tưới giúp bạn.</p>
 <form onSubmit={e=>{e.preventDefault();visit(entry)}}>
 <input aria-label="Mã trại" placeholder="Mã trại 6 số" required inputMode="numeric" maxLength={6} value={entry} onChange={e=>type(e.target.value.replace(/\D/g,''))}/>
 <button disabled={entry.length!==6}>Ghé thăm</button></form>
 {s.owner&&<><h3>Mã khôi phục</h3>
 <p>Dùng mã này để mở lại trại ở máy khác hoặc sau khi xóa cookie. Ai có mã đều làm chủ được trại, đừng gửi cho người khác.</p>
 {shown?<input aria-label="Mã khôi phục của trại" readOnly value={s.code+'-'+s.farm.key.slice(0,5)+'-'+s.farm.key.slice(5)} onClick={e=>e.target.select()}/>
 :<button onClick={()=>show(true)}>Hiện mã khôi phục</button>}
 {s.linked&&<><p>Bạn đang mở trại bằng mã khôi phục.</p><button onClick={unlink}>Về trại riêng của máy này</button></>}</>}
 </>
}
export default function Farm(){
 const sound=useGameSounds('farm:sound',soundFiles)
 const [invited]=useState(()=>new URLSearchParams(location.search).get('trai')||'')
 const [entering,enter]=useState(!!invited),[mode,choose]=useState('mine'),[text,write]=useState('')
 const [s,set]=useState(null),[tab,select]=useState(0),[error,warn]=useState(''),[message,notice]=useState('')
 const [now,clock]=useState(Date.now()),[working,lock]=useState(false)
 const social=useRef(false),state=useRef(null),pending=useRef(false),offset=useRef(0),serial=useRef(0),audio=useRef(sound)
 audio.current=sound;social.current=tab===9||tab===10
 async function load(op='sync',i,seed,code=state.current?.code||'',changing=false,key){
  if(pending.current)return false
  const active=op!=='sync'||changing
  if(active){pending.current=true;lock(true);notice('')}
  const ticket=++serial.current,prev=state.current
  try{
   const r=await post('farm/'+op,{code,i,seed,key,social:social.current,rev:prev?.farm.rev})
   if(ticket!==serial.current)return false
   if(changing){
    const toBag=!prev&&r.owner&&new URLSearchParams(location.search).get('tu')==='kho'
    if(prev&&!prev.owner&&prev.code!==r.code)post('farm/leave',{code:prev.code}).catch(()=>{})
    history.replaceState(null,'',path+(r.owner?'':'?trai='+r.code));select(toBag?2:0)
   }
   state.current=r;offset.current=r.now-Date.now();clock(r.now);set(r)
   if(active||!prev)warn('')
   if(r.message)notice(r.message)
   if(active&&!changing){
    if(op==='daily'||(prev&&level(r.farm)>level(prev.farm)))audio.current.play('win')
    else if(['harvest','collect','sell','order','build','expand','buy'].includes(op))audio.current.play('match')
    else audio.current.play('flip')
   }
   return true
  }catch(e){
   if(ticket!==serial.current)return false
   warn(errorText(e))
   if(active&&!changing)audio.current.play('miss')
   if(op!=='sync'&&e.status===409)setTimeout(()=>load(),100)
   return false
  }finally{if(active&&ticket===serial.current){pending.current=false;lock(false);enter(false)}}
 }
 async function batch(op,indices){
  for(const idx of indices){
   const ok=await load(op,idx)
   if(!ok)break
  }
 }
 useEffect(()=>{
  if(invited)visit(invited)
  const timer=setInterval(()=>clock(Date.now()+offset.current),500)
  const poll=setInterval(()=>{if(state.current&&!document.hidden)load()},5000)
  const resume=()=>{if(!document.hidden&&state.current)load()}
  document.addEventListener('visibilitychange',resume)
  return ()=>{
   serial.current++;pending.current=false;clearInterval(poll);clearInterval(timer)
   document.removeEventListener('visibilitychange',resume)
   const r=state.current
   if(r&&!r.owner)post('farm/leave',{code:r.code},{keepalive:true}).catch(()=>{})
  }
 },[])
 useEffect(()=>{
  if(!message&&!error)return
  const timer=setTimeout(()=>{notice('');if(s)warn('')},3500)
  return ()=>clearTimeout(timer)
 },[message,error,s?.farm.rev])
 const visit=code=>load('sync',null,null,code,true)
 function menu(){
  const r=state.current
  serial.current++;pending.current=false;state.current=null
  if(r&&!r.owner)post('farm/leave',{code:r.code}).catch(()=>{})
  history.replaceState(null,'',path);set(null);lock(false);warn('');notice('');write('')
 }
 async function begin(){
  if(mode==='mine')return visit('')
  if(mode==='visit')return visit(text)
  if(await askUser('Mở trại cũ trên máy này? Trại đang có ở máy này vẫn được giữ và mở lại được trong mục Bạn bè.'))load('restore',null,null,'',true,text)
 }
 async function unlink(){
  if(await askUser('Về trại riêng của máy này? Hãy giữ mã khôi phục nếu còn muốn mở lại trại đang chơi.'))load('unlink',null,null,'',true)
 }
 if(!s&&entering)return <main className="farmGame"><Cover/><p>Đang mở nông trại…</p></main>
 if(!s)return <StartScreen path={game} start={begin} disabled={working||mode==='visit'&&text.length!==6||mode==='restore'&&text.replace(/[^A-Z0-9]/g,'').length!==16}>
 <Choices title="Vào trại" value={mode} onChange={v=>{choose(v);write('');warn('')}} options={[['mine','Trại của tôi'],['visit','Thăm bạn'],['restore','Khôi phục']]}/>
 {mode==='visit'&&<input className="farmCode" aria-label="Mã trại" placeholder="Mã trại 6 số" inputMode="numeric" maxLength={6} value={text} onChange={e=>write(e.target.value.replace(/\D/g,''))}/>}
 {mode==='restore'&&<><input className="farmCode" aria-label="Mã khôi phục" placeholder="123456-ABCDE-FGHJK" autoComplete="off" maxLength={24} value={text} onChange={e=>write(e.target.value.toUpperCase())}/>
 <small>Mã nằm trong mục Bạn bè của trại cũ.</small></>}
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {farm:f,owner}=s
 const props={f,owner,send:load,batch,now},lv=level(f)
 return <main className="farmGame">

 <div className="farmStats"><b className="fv-title">Trại của {f.name}</b><b>{seasons[season(now)][0]} Cấp {lv} · {f.xp-need(lv)}/{need(lv+1)-need(lv)}</b>
 {owner?<><BusinessWallet game="farm" amount={f.coins} limited={s.linked}/>{day(now)>f.gift&&<button onClick={()=>{sound.play('win');load('daily')}}>🎁 +35</button>}</>:<button onClick={()=>visit('')}>Về trại tôi</button>}<SoundButton sound={sound}/></div>
 <SegmentedControl className="farmTabs fv-tabs" size="sm" fullWidth ariaLabel="Mục nông trại" value={tab} onChange={i=>{select(i);warn('');notice('');social.current=i===9||i===10;if(social.current)load()}} options={tabs.filter(([i])=>owner||[0,1,4].includes(i)).map(([i,t])=>[i,t+(i===2&&owner?' ('+f.bag.reduce((a,b)=>a+b,0)+')':i===5?' ('+orders(f,now).list.filter(o=>!o.done).length+')':'')])}/>
 {(error||message)&&<div className="farmToast" role="status">{error||message}</div>}
 <fieldset disabled={working} key={s.code+tab}>
 {tab===0&&<Fields {...props}/>}
 {tab===1&&<><Animals {...props}/>{owner&&<Orchard {...props}/>}</>}
 {owner&&tab===6&&<Mill {...props}/>}
 {owner&&tab===7&&<Shipping {...props}/>}
 {owner&&tab===8&&<Village {...props} edit/>}
 {owner&&[9,10].includes(tab)&&<Community {...props} s={s} club={tab===10}/>}
 {owner&&tab===2&&<Market {...props}/>}
 {owner&&tab===3&&<Build {...props}/>}
 {owner&&tab===5&&<Orders {...props}/>}
 {tab===4&&<Friends s={s} visit={visit} unlink={unlink}/>}
 </fieldset>
 <footer>{owner?'Tự lưu trên máy chủ · Lưu mã khôi phục trong mục Bạn bè để không mất trại.':'Đang thăm trại · Chỉ chủ trại có thể thu hoạch.'}</footer>
 <ModeButton onClick={menu}>⚙ Đổi trại</ModeButton>
 </main>
}
