import React,{useState,useEffect,useRef} from 'react'
import StartScreen from '../../StartScreen'
import ModeButton from '../../ModeButton'
import GameSelect from '../../ui/GameSelect'
import SegmentedControl from '../../ui/SegmentedControl'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import win from '../memory/audio/win.mp3'
import {visitNote} from '../airport/visit.mjs'
import {decorNote} from '../furniture/decor.mjs'
import BusinessWallet from '../BusinessWallet'
import {wares as products} from '../tailor/clothes.mjs'
import {accepts} from '../freight/rules.mjs'
import Scene from './Scene'
import Loading from './Loading'
import {classes,places,seas,upgrades,level,nextXp,room,held,berths,offerCount,refreshCost,progress,questPay} from './rules.mjs'
import './port.css'

const tabs=['Bến cảng','Kho cảng','Nâng cấp','Nhiệm vụ']
const targets={market:'Siêu thị',bistro:'Nhà hàng',town:'Thị trấn',factory:'Nhà máy',tailor:'Xưởng may'}
const label=i=>products[i][0]+' '+products[i][1]
function Amount({max,value,set,name}){
 return <input type="number" min="1" max={max} aria-label={name} value={value} onChange={e=>set(e.target.value)}/>
}
export default function Port(){
 const sound=useGameSounds('port:sound',{flip,match,win})
 const [s,set]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(''),[notice,tell]=useState('')
 const [tab,show]=useState(new URLSearchParams(location.search).get('tab')==='kho'?1:0),[open,enter]=useState(null),[now,time]=useState(0)
 const [source,from]=useState('farm'),[item,pick]=useState(-1),[qty,many]=useState('1')
 const [target,to]=useState('market'),[out,send2]=useState(-1),[outQty,outMany]=useState('1')
 const offset=useRef(0),seq=useRef(0),pending=useRef(false),state=useRef(null)
 async function send(op,data={},silent=false){
  if(pending.current)return false
  const id=++seq.current
  const was=state.current?.g.quests
  if(!silent){pending.current=true;lock(true);warn('');tell('')}
  try{
   const r=await post('port/'+op,{...data,rev:state.current?.g.rev})
   if(seq.current!==id)return false
   offset.current=r.now-Date.now();time(r.now);state.current=r;set(r)
   if(r.message)tell(r.message)
   if(op!=='sync')sound.play(op==='collect'||op==='sail'?'match':op==='quest'&&r.g.quests>(was||0)?'win':'flip')
   return true
  }catch(e){
   if(seq.current===id){
    warn(errorText(e))
    if(e.status===409){pending.current=false;send('sync',{},true)}
   }
   return false
  }finally{if(seq.current===id||!silent){pending.current=false;lock(false)}}
 }
 useEffect(()=>{
  if(!s)return
  const sync=()=>{if(!document.hidden)send('sync',{},true)}
  const poll=setInterval(sync,8000),tick=setInterval(()=>time(Date.now()+offset.current),500)
  document.addEventListener('visibilitychange',sync)
  return ()=>{clearInterval(poll);clearInterval(tick);document.removeEventListener('visibilitychange',sync)}
 },[!!s])
 async function menu(){
  if(!await askUser('Quay về màn hình bắt đầu? Tàu vẫn chạy và cách xếp hàng được giữ lại.'))return
  seq.current++;state.current=null;set(null);enter(null);warn('');tell('');lock(false);pending.current=false
 }
 if(!s)return <StartScreen path="quan-ly-cang-bien" disabled={busy} start={()=>{sound.prepare();send('sync')}}>
 <small>Chưa có hàng vẫn chơi được: nhận chở hàng thuê, tàu về là có tiền vào ví chung.</small>
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {g}=s,lv=level(g),ship=g.ships.find(v=>v.id===open)
 const home=g.away.find(v=>v.until<=now)
 const alert=(error||notice)&&<div className="pt-alert" role="status">{error||notice}</div>
 const top=<><ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>
 <div className="pt-top"><BusinessWallet amount={g.coins} game="port"/><b>⚓ Cấp {lv}<small>{g.xp}/{nextXp(lv)} kinh nghiệm</small></b><SoundButton sound={sound}/></div></>
 if(ship)return <main className="pt-game">{top}{alert}<Loading key={ship.id} ship={ship} g={g} now={now} busy={busy} back={()=>{enter(null);warn('');tell('')}}
  sail={async(load,back)=>{if(await send('sail',{id:ship.id,load,back}))enter(null)}}
  release={async()=>{if(await askUser('Cho tàu này rời bến mà không chở hàng?')&&await send('release',{id:ship.id}))enter(null)}}/></main>
 const offers=g.offers.slice(0,offerCount(s.pop)),fullDock=g.ships.length>=berths(g)
 const stock=source==='farm'?s.farm:s.mill,choices=products.flatMap((_,i)=>stock[i]>0?[i]:[]),inItem=choices.includes(item)?item:choices[0]
 const space=room(g)-held(g),inMax=Math.min(100,stock[inItem]||0,space)
 const mine=products.flatMap((_,i)=>g.bag[i]>0?[i]:[]),fit=mine.filter(i=>accepts(target,i)),outItem=fit.includes(out)?out:fit[0],outMax=Math.min(100,g.bag[outItem]||0)
 const valid=(v,max)=>Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=max
 const jobs=progress(g,s.counts),ready=g.quest&&jobs.every(j=>j.have>=j.goal)
 return <main className="pt-game">{top}
 <SegmentedControl className="pt-tabs" size="sm" fullWidth ariaLabel="Mục cảng" value={tab} onChange={k=>{show(k);warn('');tell('')}} options={tabs.map((t,k)=>[k,t])}/>
 {alert}
 <fieldset className="pt-body" disabled={busy}>
 {tab===0&&<div className="pt-home">
 <Scene g={g} now={now} open={enter} collect={v=>send('collect',{id:v.id})}/>
 <div className="pt-panel">
 {home&&<button className="primary" onClick={()=>send('collect',{id:home.id})}>🪙 Nhận {home.pay} xu · tàu {places[home.place][0]} đã về</button>}
 <div className="pt-row"><h2>Tàu chào hàng</h2><button disabled={g.coins<refreshCost} onClick={()=>send('refresh')}>🔄 Đổi · {refreshCost} xu</button></div>
 {offers.map((o,i)=><div key={o.seed} className="pt-offer"><span>{places[o.place][1]}</span>
 <div><b>{places[o.place][0]} · {classes[o.cls][0]}</b><small>{seas[o.sea].join(' ')} · giá {o.rate}% · thích {o.wants.map(w=>products[w][0]).join(' ')}</small><small>📜 {o.order.count} {products[o.order.i][1].toLowerCase()} → +{o.order.bonus} xu</small></div>
 <button className="primary" disabled={fullDock} onClick={()=>send('dock',{i})}>{fullDock?'Kín bến':'Cho cập bến'}</button></div>)}
 <p>{g.ships.length?'Chạm tàu đang neo để xếp hàng.':'Cho một tàu cập bến để bắt đầu xếp hàng.'} {s.pop<45&&<a href="/thi-tran-hanh-phuc">Thị trấn đông dân hơn sẽ có thêm tàu ↗</a>}</p>
 {g.green>0&&<small>📦 Hộp giấy tái chế · {g.green} chuyến tới thêm 15% tiền</small>}
 {g.power>0&&<small>⚡ Cần cẩu điện · {g.power} chuyến tới thêm 10% tiền</small>}
 {visitNote(g,'port')&&<small>{visitNote(g,'port')}</small>}{decorNote(g,'port')&&<small>{decorNote(g,'port')}</small>}
 {g.care>now&&<small>🔧 Cần cẩu vừa bảo dưỡng · mỗi chuyến thêm 6% tiền</small>}
 {g.wing>0&&<small>🏗️ Cầu tàu tầng {g.wing} · mỗi chuyến thêm {g.wing*3}% tiền</small>}
 {g.history[0]&&<small>Chuyến gần nhất: {places[g.history[0].place][0]} · +{g.history[0].pay} xu. Tổng {g.sent} chuyến, {g.earned} xu.</small>}
 </div></div>}
 {tab===1&&<div className="pt-two">
 <section className="pt-panel"><div className="pt-row"><h2>🏚️ Kho cảng</h2><b>{held(g)}/{room(g)} món</b></div>
 <progress value={held(g)} max={room(g)}/>
 {mine.length?<div className="pt-goods">{mine.map(i=><span key={i}>{products[i][0]}<b>{g.bag[i]}</b><small>{products[i][1]}</small></span>)}</div>:<p>Kho đang trống.</p>}
 </section>
 <section className="pt-panel"><h2>📥 Nhập hàng vào kho</h2>
 <SegmentedControl size="sm" fullWidth ariaLabel="Nơi gửi" value={source} onChange={v=>{from(v);many('1')}} options={[['farm','🌾 Nông trại'],['factory','🏭 Nhà máy']]}/>
 {choices.length?<div className="pt-form"><GameSelect ariaLabel="Hàng nhập" value={inItem} options={choices.map(i=>[i,label(i)+' · còn '+stock[i]])} onChange={v=>{pick(v);many('1')}}/>
 <Amount name="Số lượng nhập" max={inMax} value={qty} set={many}/><button onClick={()=>many(String(Math.max(1,inMax)))}>Tối đa</button>
 <button className="primary" disabled={!valid(qty,inMax)} onClick={()=>send('import',{source,i:inItem,count:Number(qty)})}>{space?'Nhập kho':'Kho đã đầy'}</button></div>
 :<p>{source==='farm'?<>Trại chưa có hàng. <a href="/nong-trai-vui-ve">Ra trại thu hoạch ↗</a></>:<>Nhà máy chưa có thành phẩm. <a href="/quan-ly-nha-may-che-bien">Mở nhà máy ↗</a></>}</p>}
 <a href={'/van-chuyen-hang-hoa?don='+source+'&to=harbor'+(inItem===undefined?'':'&item='+inItem)}>🚚 Chở bằng xe tải để nhận thêm cước ↗</a>
 <a href="/xuong-may-hanh-phuc?tab=chuoi">🧵 Gửi quần áo từ xưởng may ↗</a>
 <a href="/nha-may-tai-che?tab=chuoi">♻️ Gửi hàng xanh từ nhà máy tái chế ↗</a>
 </section>
 <section className="pt-panel"><h2>📤 Chuyển hàng cho chuỗi</h2>
 <SegmentedControl size="sm" fullWidth ariaLabel="Nơi nhận" value={target} onChange={v=>{to(v);outMany('1')}} options={Object.entries(targets)}/>
 {fit.length?<div className="pt-form"><GameSelect ariaLabel="Hàng chuyển đi" value={outItem} options={fit.map(i=>[i,label(i)+' · có '+g.bag[i]])} onChange={v=>{send2(v);outMany('1')}}/>
 <Amount name="Số lượng chuyển" max={outMax} value={outQty} set={outMany}/><button onClick={()=>outMany(String(outMax))}>Tối đa</button>
 <button className="primary" disabled={!valid(outQty,outMax)} onClick={()=>send('transfer',{target,i:outItem,count:Number(outQty)})}>Chuyển hàng</button></div>:<p>Kho chưa có món {targets[target].toLowerCase()} cần.</p>}
 {outItem!==undefined&&<a href={'/van-chuyen-hang-hoa?don=harbor&to='+target+'&item='+outItem}>🚚 Chở bằng xe tải để nhận thêm cước ↗</a>}
 </section></div>}
 {tab===2&&<div className="pt-ups">{Object.entries(upgrades).map(([key,[icon,name,text,costs]])=>{
  const cost=costs[g.up[key]]
  return <div key={key} className="pt-offer"><span>{icon}</span><div><b>{name} · {g.up[key]}/{costs.length}</b><small>{text}</small><i>{costs.map((_,k)=><em key={k} className={k<g.up[key]?'on':''}/>)}</i></div>
  <button className="primary" disabled={!cost||g.coins<cost} onClick={()=>send('upgrade',{key})}>{cost?cost+' xu':'Tối đa'}</button></div>})}</div>}
 {tab===3&&<div className="pt-panel pt-quest"><div className="pt-row"><h2>📋 Nhiệm vụ chuỗi số {g.quests+1}</h2><b>🎁 {questPay(g)} xu</b></div>
 <p>{g.quest?'Làm đủ mười bốn việc ở mười bốn trò để nhận thưởng vào ví chung.':'Nhận nhiệm vụ để bắt đầu đếm. Mỗi trò trong chuỗi góp một việc.'}</p>
 {jobs.map(j=>{const ok=j.have>=j.goal,done=Math.min(j.have,j.goal);return <div key={j.key} className={'pt-job'+(ok?' pt-ok':'')}><span>{ok?'✅':j.icon}</span><div><b>{j.name}</b><progress value={done} max={j.goal}/></div><strong>{done}/{j.goal}</strong>{j.path?<a href={'/'+j.path} aria-label={'Mở trò: '+j.name}>↗</a>:<button aria-label="Về bến cảng" onClick={()=>show(0)}>⚓</button>}</div>})}
 <button className="primary" disabled={!!g.quest&&!ready} onClick={()=>send('quest')}>{!g.quest?'Nhận nhiệm vụ':ready?'Nhận '+questPay(g)+' xu':'Chưa hoàn thành'}</button></div>}
 </fieldset></main>
}
