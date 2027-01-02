import {visitNote} from '../airport/visit.mjs'
import { later } from '../../later'
import {decorNote} from '../furniture/decor.mjs'
import BusinessWallet from '../BusinessWallet'
import React,{useState,useRef,useEffect} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import SegmentedControl from '../../ui/SegmentedControl'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {availableItem,goods,capacity,tiers,expansion,limit,unlocked,upgrades,delay,buyPrice,season,seasons,happening,happenings,guests,inSeason} from './rules.mjs'
import Cover from './Cover'
import './market.css'

const soundFiles={flip,match,miss,win}

const path='/quan-ly-sieu-thi'
const tabs=['Thu ngân','Hàng hóa','Nâng cấp','Sổ sách','Chơi chung']
const people=['👩🏻','👨🏽','👵🏻','🧑🏻‍🦱','👨🏻‍🦳','👩🏽‍🦰']
function Checkout({g,now,send,switchTo}){
 const [coins,setCoins]=useState([])
 const change=coins.reduce((a,b)=>a+b,0)
 const b=g.bill
 const done=b&&b.scanned===b.items.length
 const keyRef=useRef()
 keyRef.current={b,done,change,coins,send}
 useEffect(()=>{
  if(!b)return
  const onKey=e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,dialog')||document.querySelector('dialog[open]'))return
   const {b:bill,done:isDone,change:ch,coins:cs,send:go}=keyRef.current
   if(!bill)return
   if(!isDone&&e.code==='Space'){e.preventDefault();go('scan',{i:bill.scanned,bill:bill.id});return}
   if(isDone){
    if(e.key==='Enter'){e.preventDefault();go('pay',{bill:bill.id,value:ch});return}
    if(e.key==='Backspace'&&cs.length){e.preventDefault();setCoins(list=>list.slice(0,-1));return}
    const idx=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code)
    if(idx>=0){
     const v=[1,2,5,10][idx]
     if(ch+v<=bill.cash){e.preventDefault();setCoins(list=>[...list,v])}
    }
   }
  }
  window.addEventListener('keydown',onKey)
  return()=>window.removeEventListener('keydown',onKey)
 },[Boolean(b)])
 if(!b){
  const any=g.inventory.some((v,i)=>v.shelf&&v.price<=limit(g,i))
  const broke=g.money<3&&g.inventory.every(v=>!v.back&&!v.shelf)
  return <div className="mkWaiting"><span>🛒</span>
  <h3>{any?'Khách đang chọn hàng…':'Chưa có hàng phù hợp trên kệ'}</h3>
  {!any&&<><p>Hãy xếp hàng lên kệ hoặc giảm giá các món quá đắt.</p>
  {broke?<button onClick={()=>send('aid')}>Nhận 3 quả táo tiếp vốn</button>:<button onClick={()=>switchTo(1)}>Xem hàng hóa</button>}</>}</div>
 }
 const amount=b.items.slice(0,b.scanned).reduce((sum,v)=>sum+v.price,0)
 return <div className="mkCheckout">
 <div className="mkCheckoutMain">
 <div className="mkLine"><b><span className="mkFace">{people[(b.id-1)%people.length]}</span> {b.kind?guests[b.kind][0]+' '+guests[b.kind][1]:'Khách #'+b.id}</b><b>Đã quét {b.scanned}/{b.items.length}</b></div>
 {b.kind>0&&<p className="mkGuest">{guests[b.kind][2]}</p>}
 <div className="mkBelt">{b.items.map(({i},j)=><span key={j} className={j<b.scanned?'past':j===b.scanned?'current':''}>{goods[i][0]}</span>)}</div>
 {!done?<>
 <button className="mkMain" onClick={()=>send('scan',{i:b.scanned,bill:b.id})}><i aria-hidden="true"/> {g.owned.scanner?'Quét cả giỏ':'Quét mã · '+goods[b.items[b.scanned].i][1]} <kbd>Space</kbd></button>
 {g.on.cashier&&!b.scanned?<p>Thu ngân tự thanh toán sau {Math.max(0,Math.ceil((b.arrived+delay(g)-now)/1000))} giây</p>:<p>Quét đủ hàng<span className="keys-only"> (Space)</span> để nhận tiền và trả lại tiền thừa.</p>}
 </>:<>
 <div className="mkLine"><b>Trả lại · {change} xu</b><div className="mkChangeBtns"><button disabled={!coins.length} onClick={()=>setCoins(list=>list.slice(0,-1))} title="Hoàn tác 1 đồng (Backspace)">↶ Bớt</button><button disabled={!coins.length} onClick={()=>setCoins([])}>Nhập lại</button></div></div>
 <div className="mkCoins">{[1,2,5,10].map((v,idx)=><button key={v} disabled={change+v>b.cash} onClick={()=>setCoins(list=>[...list,v])}>+{v} xu <kbd>{idx+1}</kbd></button>)}</div>
 <button className="mkMain" onClick={()=>send('pay',{bill:b.id,value:change})}>Xác nhận thanh toán <kbd>Enter</kbd></button></>}
 </div>
 <div className="mkReceipt">
 {b.items.slice(0,b.scanned).map(({i,price},j)=><div className="mkLine" key={j}><span>{goods[i][1]}</span><span>{price} xu</span></div>)}
 <div className="mkLine mkTotal"><b>Tổng cộng</b><b>{amount} xu</b></div>
 {done&&<div className="mkLine"><b>Khách đưa</b><b>{b.cash} xu</b></div>}
 </div>
 </div>
}
const sent=v=>(v.fromFarm||0)+(v.fromFactory||0)+(v.fromPort||0)+(v.fromTailor||0)+(v.fromRecycle||0)
function Item({g,send,i}){
 const regular=i<unlocked(g)
 const v=g.inventory[i],cap=capacity(g)
 const [icon,label,,base]=goods[i],cost=buyPrice(g,i)
 const [price,edit]=useState(String(v.price))
 useEffect(()=>edit(String(v.price)),[v.price])
 return <article>
 <div className="mkLine"><b>{icon} {label}{inSeason(g,i)?' '+seasons[season(g)][0]:''}</b><small>Kho {v.back} · Kệ {v.shelf}/{cap}</small></div>
 {v.fromFactory>0&&<small>🏭 Đã nhận từ nhà máy · {v.fromFactory} món</small>}
 {v.fromPort>0&&<small>⚓ Đã nhận từ cảng · {v.fromPort} món</small>}
 {v.fromTailor>0&&<small>🧵 Đã nhận từ xưởng may · {v.fromTailor} món</small>}
 {v.fromRecycle>0&&<small>♻️ Đã nhận từ nhà máy tái chế · {v.fromRecycle} món</small>}
 {v.fromFarm>0&&<small>🌾 Đã nhận từ trại · {v.fromFarm} món</small>}
 <div className="mkShelf">{Array.from({length:cap},(_,j)=><span key={j}>{j<v.shelf?icon:'·'}</span>)}</div>
 <div className="mkLine"><small>{regular?'Giá nhập '+cost+' xu':'Hàng tự cung cấp'}</small><button disabled={!v.back||v.shelf>=cap} onClick={()=>send('stock',{i})}>Xếp lên kệ</button></div>
 {regular&&<div className="mkBuy">{[1,5,10].map(n=><button key={n} disabled={v.back+n>100||cost*n>g.money} onClick={()=>send('order',{i,value:n})}>Nhập {n}<small>{n*cost} xu</small></button>)}</div>}
 <form onSubmit={e=>{e.preventDefault();send('price',{i,value:Number(price)})}}>
 <label>Giá bán <input aria-label={'Giá bán '+label} type="number" min="1" max="99" required value={price} onChange={e=>edit(e.target.value)}/></label>
 <button disabled={v.price===Number(price)}>Lưu giá</button></form>
 <small>Gợi ý {base} xu · {v.price>limit(g,i)?'Quá đắt, khách bỏ qua':(v.fromFarm||v.fromFactory||v.fromPort||v.fromTailor||v.fromRecycle)?'Trong mức khách chấp nhận':v.price<cost?'Đang bán lỗ':'Lãi gộp '+(v.price-cost)+' xu/món'}</small>
 </article>
}
function Upgrade({g,send}){
 return <>
 <article><b>{tiers[g.tier]} · {unlocked(g)} mặt hàng từ nhà cung cấp</b>
 {g.tier<3?<><p>Mở {tiers[g.tier+1]} để bán thêm {goods.slice(unlocked(g),unlocked(g)+3).map(v=>v[0]).join(' ')}</p>
 <button disabled={g.money<expansion[g.tier]} onClick={()=>send('expand',{i:g.tier})}>Mở rộng · {expansion[g.tier]} xu</button></>:<p>🏆 Đã đạt quy mô lớn nhất!</p>}</article>
 {Object.entries(upgrades).map(([key,[name,cost,desc]],i)=><article key={key}>
 <b>{name}</b><p>{desc}</p>
 {g.owned[key]?i<2?<button onClick={()=>send('toggle',{key})}>{g.on[key]?'Đang làm · Cho nghỉ':'Đang nghỉ · Vào ca'}</button>:<strong>✓ Đã lắp đặt</strong>:<button disabled={g.money<cost} onClick={()=>send('upgrade',{key})}>{i<2?'Tuyển':'Mua'} · {cost} xu</button>}
 </article>)}
 </>
}
function Today({g}){
 const [icon,name,hot]=seasons[season(g)],[mark,title,note]=happenings[happening(g)]
 return <div className="mkToday"><span>{icon} <b>{name}</b> · khách tìm {hot.filter(i=>i<unlocked(g)).map(i=>goods[i][0]).join(' ')||'món ở tầng sau'}</span><span>{mark} <b>{title}</b> · {note}</span></div>
}
function Books({g}){
 return <><Today g={g}/>
  {g.residents>0&&<small>🏡 {g.residents} cư dân · Giỏ hàng lớn hơn</small>}
 <h3>Ngày {g.day} · {g.sales}/8 hóa đơn</h3>
 {[['Doanh thu',g.revenue],['Nhập hàng và đầu tư',-g.cost],['Phí nhân viên',-g.fees],['Lãi ròng của tiệm',g.revenue-g.cost-g.fees],['Số dư khả dụng',g.money]].map(([k,v])=><div className="mkLine" key={k}><span>{k}</span><b>{v} xu</b></div>)}
 <p>Đã phục vụ {g.customers} khách. Mỗi 8 hóa đơn bắt đầu một ngày mới.</p>
 <h3>7 ngày gần nhất</h3>
 {!g.history.length&&<p>Chưa có ngày nào kết sổ.</p>}
 {g.history.map(h=><article key={h.day}><b>Ngày {h.day} · {h.net>=0?'+':''}{h.net} xu</b><p>Thu {h.revenue} · Chi {h.cost} · Phí {h.fees}</p></article>)}
 </>
}
function Team({s,visit}){
 const [entry,type]=useState(''),[label,copy]=useState('Chép liên kết')
 const link=location.origin+path+'?shop='+s.code
 return <>
 <h3>Mã siêu thị · {s.code}</h3>
 <input value={link} readOnly aria-label="Liên kết siêu thị" onClick={e=>e.target.select()}/>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(link);copy('Đã sao chép!')}catch{copy('Hãy sao chép ô phía trên')}}}>{label}</button>
 <p>Chỉ chia sẻ với người bạn tin tưởng. Ai có mã cũng có thể bán hàng và dùng tiền của siêu thị.</p>
 <b>Chủ tiệm · {s.g.name}</b>
 <p>Người hỗ trợ ({s.guests.length}/3) · {s.guests.join(', ')||'Chưa có'}</p>
 <form onSubmit={e=>{e.preventDefault();visit(entry)}}>
 <input aria-label="Mã siêu thị" inputMode="numeric" placeholder="Mã siêu thị 6 số" maxLength={6} value={entry} onChange={e=>type(e.target.value.replace(/\D/g,''))}/>
 <button disabled={entry.length!==6}>Tham gia</button></form>
 {!s.owner&&<button onClick={()=>visit('')}>Về tiệm của tôi</button>}
 </>
}
export default function Market(){
 const sound=useGameSounds('market:sound',soundFiles)
 const [invited]=useState(()=>new URLSearchParams(location.search).get('shop')||'')
 const [entering,enter]=useState(!!invited),[mode,choose]=useState('mine'),[text,write]=useState('')
 const [s,set]=useState(null),[tab,select]=useState(0),[notice,tell]=useState(''),[busy,lock]=useState(false),[now,time]=useState(Date.now())
 const current=useRef(null),pending=useRef(false),seq=useRef(0),offset=useRef(0),audio=useRef(sound)
 audio.current=sound
 async function send(op,data={}){
  if(pending.current)return false
  const prev=current.current,join=op==='join',active=op!=='sync'
  const ticket=++seq.current
  if(active){pending.current=true;lock(true);tell('')}
  try{
   const r=await post('market/'+(join?'sync':op),{code:prev?.code,rev:prev?.g.rev,...data})
   if(ticket!==seq.current)return false
   if(join){
    if(prev&&!prev.owner&&prev.code!==r.code)post('market/leave',{code:prev.code}).catch(()=>{})
    const fromFarm=!prev&&r.owner&&new URLSearchParams(location.search).get('tu')==='trai'
    history.replaceState(null,'',path+(r.owner?'':'?shop='+r.code));select(fromFarm?1:0)
   }
   offset.current=r.now-Date.now();time(r.now)
   current.current=r;set(r)
   if(r.message)tell(r.message)
   if(active&&!join){
    if(op==='expand')audio.current.play('win')
    else if(['pay','upgrade'].includes(op))audio.current.play('match')
    else audio.current.play('flip')
   }
   return true
  }catch(e){
   if(ticket!==seq.current)return false
   tell(errorText(e))
   if(active&&!join)audio.current.play('miss')
   if(!join&&active&&e.status===409)setTimeout(()=>send('sync'),100)
   return false
  }finally{if(active&&ticket===seq.current){pending.current=false;lock(false);enter(false)}}
 }
 async function stockAll(){
  const g0=current.current?.g
  if(!g0)return
  const cap=capacity(g0)
  const list=g0.inventory.flatMap((v,i)=>availableItem(g0,i)&&v.back>0&&v.shelf<cap?[i]:[])
  for(const i of list){
   const ok=await send('stock',{i})
   if(!ok)break
  }
 }
 const visit=code=>{if(!current.current)enter(true);return send('join',{code})}
 async function menu(){
  if(current.current&&!await askUser('Rời tiệm hiện tại và quay ra màn hình bắt đầu?'))return
  const r=current.current
  seq.current++;pending.current=false;current.current=null
  if(r&&!r.owner)post('market/leave',{code:r.code}).catch(()=>{})
  history.replaceState(null,'',path);set(null);lock(false);tell('');write('')
 }
 useEffect(()=>{
  if(invited)visit(invited)
  let stopped=false,t
  async function poll(){
   if(current.current&&!document.hidden)await send('sync')
   if(!stopped)t=later(poll,1400)
  }
  t=later(poll,1400)
  const timer=setInterval(()=>time(Date.now()+offset.current),500)
  return ()=>{
   stopped=true;seq.current++;pending.current=false;clearInterval(timer);t?.()
   const r=current.current
   if(r&&!r.owner)post('market/leave',{code:r.code},{keepalive:true}).catch(()=>{})
  }
 },[])
 useEffect(()=>{
  if(notice&&s){const t=setTimeout(()=>tell(''),3200);return ()=>clearTimeout(t)}
 },[notice,!!s])
 if(!s&&entering)return <main className="mkGame"><h2>Đang mở cửa…</h2></main>
 if(!s)return <StartScreen path={path.slice(1)} start={()=>visit(mode==='visit'?text:'')} disabled={mode==='visit'&&text.length!==6}>
 <Choices title="Vào tiệm" value={mode} onChange={v=>{choose(v);write('')}} options={[['mine','Tiệm của tôi'],['visit','Tiệm bạn bè']]}/>
 {mode==='visit'&&<input className="mkCode" aria-label="Mã siêu thị" placeholder="Mã siêu thị 6 số" inputMode="numeric" maxLength={6} value={text} onChange={e=>write(e.target.value.replace(/\D/g,''))}/>}
 {notice&&<p role="alert">{notice}</p>}
 </StartScreen>
 const {g}=s
 return <main className={g.bill&&tab===0?"mkGame mkServing":"mkGame"}>
 <div className="mkStore"><Cover g={g}/><h1>{tiers[g.tier]} · {g.name}</h1></div>
 <header><BusinessWallet game="market" amount={g.money} limited={!s.owner}/><span>{seasons[season(g)][0]} Ngày {g.day} · {g.sales}/8</span><div style={{display:'flex',gap:6,alignItems:'center'}}><SoundButton sound={sound}/><button onClick={()=>select(4)}>👥 {s.guests.length+1}/4</button></div></header>
 <SegmentedControl className="mkTabs" size="sm" fullWidth ariaLabel="Mục siêu thị" value={tab} onChange={i=>{select(i);tell('')}} options={tabs.map((label,i)=>[i,label])}/>
 {notice&&<div role="status" className="mkToast">{notice}</div>}
 <fieldset disabled={busy} key={s.code}>
 {tab===0&&<Checkout key={g.serial} {...{g,now,send}} switchTo={select}/>}
 {tab===1&&<>{s.owner&&<p>🌾 <a href="/nong-trai-vui-ve?tu=kho">Chuyển hàng từ nông trại ↗</a> · <a href="/van-chuyen-hang-hoa?don=market">🚚 Chở hàng ↗</a> · <a href="/quan-ly-nha-may-che-bien?tab=out">🏭 Nhà máy ↗</a> · <a href="/quan-ly-cang-bien?tab=kho">⚓ Kho cảng ↗</a> · <a href="/xuong-may-hanh-phuc?tab=chuoi">🧵 Xưởng may ↗</a> · <a href="/nha-may-tai-che?tab=chuoi">♻️ Tái chế ↗</a></p>}{visitNote(g,'market')&&<p>{visitNote(g,'market')}</p>}{decorNote(g,'market')&&<p>{decorNote(g,'market')}</p>}{g.green>0&&<p>📦 Hộp giấy tái chế · {g.green} hóa đơn tới thêm 4 xu</p>}<Today g={g}/>{g.inventory.some((v,i)=>availableItem(g,i)&&v.back>0&&v.shelf<capacity(g))&&<button className="mkMain mkStockAll" onClick={stockAll}>📦 Xếp tất cả hàng lên kệ</button>}<div className="mkItems">{g.inventory.flatMap((v,i)=>availableItem(g,i)?[i]:[]).sort((a,b)=>sent(g.inventory[b])-sent(g.inventory[a])).map(i=><Item key={i} {...{g,i,send}}/>)}</div></>}
 {tab===2&&<Upgrade {...{g,send}}/>}
 {tab===3&&<Books g={g}/>}
 {tab===4&&<Team s={s} visit={visit}/>}
 </fieldset>
 <footer>Tự lưu trên máy chủ · Giữ cookie trình duyệt để quay lại tiệm.</footer>
 <ModeButton onClick={menu}>⚙ Đổi tiệm</ModeButton>
 </main>
}
