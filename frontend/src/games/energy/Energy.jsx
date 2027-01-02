import React,{useState,useEffect,useRef} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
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
import {products} from '../farm/rules.mjs'
import Scene,{Street,clock} from './Scene'
import Wiring from './Wiring'
import {plants,skies,sources,gives,upgrades,lamps,clients,fuelPrice,fuelRoom,level,nextXp,room,charge,fuel,openPlots,orderCount,pending,slot,slotTime,sky,night,price,dusty,output,growCost,refund} from './rules.mjs'
import './energy.css'

const tabs=['Nhà máy','Nối điện','Bán điện','Chuỗi','Phố đèn','Nâng cấp']
const valid=(v,max)=>Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=max
const Amount=({name,max,value,set})=><input type="number" min="1" max={max} aria-label={name} value={value} onChange={e=>set(e.target.value)}/>

// Ô đất đang chọn: xây trạm mới hoặc chăm trạm đã có.
function Plot({g,now,at,send}){
 const p=g.plants[at],lv=level(g)
 if(at>=openPlots(g))return <p>Ô {at+1} mở ở cấp {at-2}. Nối điện và giao hợp đồng để lên cấp.</p>
 if(p){
  const [icon,name]=plants[p.kind],cost=growCost(p),dust=dusty(g,p,now),made=output(g,p,now)
  return <div className="en-line en-order"><div><b>{icon} {name} · cấp {p.lv}</b><small>{made?'Đang làm '+made+' số điện mỗi 10 phút'+(g.care>now?' 🔧':''):p.kind==='bio'?'Hết nhiên liệu, hãy tiếp thêm':'Đang nghỉ ban đêm'}{dust&&' · bám bụi nên còn một nửa'}</small></div>
  <div className="en-acts">{dust&&<button className="primary" onClick={()=>send('clean',{at})}>🧽 Lau bụi</button>}<button className={dust?'':'primary'} disabled={!cost||g.coins<cost} onClick={()=>send('grow',{at})}>{cost?'Nâng cấp · '+cost+' xu':'Lớn nhất'}</button>
  <button onClick={async()=>{if(await askUser('Gỡ '+name.toLowerCase()+' và nhận lại '+refund(p)+' xu?'))send('remove',{at})}}>Gỡ</button></div></div>
 }
 return <><b>Xây trạm ở ô {at+1}</b>{Object.entries(plants).map(([kind,[icon,name,cost,need,rates,dark]])=><div key={kind} className="en-line"><span>{icon}</span><div><b>{name}</b><small>{Math.min(...rates)===Math.max(...rates)?'Luôn '+rates[0]+' số điện':skies.map((v,k)=>v[0]+rates[k]).join(' ')}{!dark&&' · đêm nghỉ'}{kind==='bio'&&' · cần nhiên liệu'}</small></div>
 <button className="primary" disabled={need>lv||g.coins<cost} onClick={()=>send('build',{at,kind})}>{need>lv?'Cấp '+need:cost+' xu'}</button></div>)}</>
}
function Market({s,now,send}){
 const {g}=s,have=charge(g),[qty,many]=useState(''),n=qty===''?have:Number(qty),ok=valid(n,have),cost=price(now)
 const next=Array.from({length:6},(_,k)=>(slot(now)+k)*slotTime)
 return <div className="en-two"><section><div className="en-row"><h2>💰 Bán điện theo giá</h2><b>⚡ {have}/{room(g)}</b></div>
 <p>Giá đang là <b>{cost} xu</b> một số điện, đổi sau {clock((slot(now)+1)*slotTime-now)}.</p>
 <ol className="en-chart" aria-label="Giá điện và thời tiết một giờ tới">{next.map((t,k)=><li key={t} title={price(t)+' xu, trời '+skies[sky(t)][1].toLowerCase()}><span className="en-bar"><b>{price(t)}</b><i style={{height:price(t)*13+'px'}}/></span><span aria-hidden="true">{night(t)?'🌙':''}{skies[sky(t)][0]}</span><small>{k?'+'+k*10+' phút':'Bây giờ'}</small></li>)}</ol>
 <small>Cột là giá mỗi số điện. Ban đêm giá cao hơn 1 xu nhưng pin mặt trời nghỉ.</small>
 <div className="en-form"><Amount name="Số điện bán" max={have} value={qty===''?have:qty} set={many}/><button onClick={()=>many('')}>Hết</button>
 <button className="primary" disabled={!ok} onClick={async()=>{if(await send('sell',{count:n}))many('')}}>Bán{ok?' · +'+cost*n+' xu':''}</button></div></section>
 <section><h2>📋 Hợp đồng cấp điện</h2>
 {g.orders.slice(0,orderCount(s.pop)).map(o=><div key={o.seed} className="en-line en-order"><div><b>{clients[o.who]} · {o.pay} xu</b><small>{Math.min(have,o.need)}/{o.need} số điện</small><progress aria-label={'Điện cho '+clients[o.who]} value={Math.min(have,o.need)} max={o.need}/></div>
 <div className="en-pair"><button className="primary" disabled={have<o.need} onClick={()=>send('order',{order:o.seed})}>Giao</button><button disabled={now<g.skip} aria-label={'Đổi hợp đồng của '+clients[o.who]} onClick={()=>send('skip',{order:o.seed})}>🔄</button></div></div>)}
 <small>{s.pop<30?<a href="/thi-tran-hanh-phuc">Thị trấn đông dân hơn sẽ có thêm hợp đồng ↗</a>:'Khách quen đang rất đông.'}</small></section></div>
}
function Chain({s,send}){
 const {g,gifts,open,waste}=s,have=charge(g),space=fuelRoom-fuel(g)
 const mine=products.flatMap((_,i)=>waste.farm[i]>=2?[i]:[]),[item,pick]=useState(-1),i=mine.includes(item)?item:mine[0]
 const lots=n=>Math.min(10,space,Math.floor((n||0)/2)),organic=lots(waste.organic),food=lots(waste.farm[i])
 return <div className="en-two"><section><div className="en-row"><h2>⚡ Cấp điện cho chuỗi</h2><b>Pin {have}/{room(g)}</b></div>
 {Object.entries(gives).map(([key,[icon,name,need,uses,text]])=>{const left=gifts[key]
 return <div key={key} className="en-line"><span>{icon}</span><div><b>{name}</b><small>{text} · {key==='town'?uses+' phút':uses+' lượt'}{left?' · còn '+left:''}</small></div>
 <button className="primary" disabled={have<need||!open.includes(key)||left>uses*2} aria-label={'Cấp '+need+' số điện cho '+name} onClick={()=>send('give',{target:key})}>{open.includes(key)?'⚡ '+need:'Chưa mở'}</button></div>})}</section>
 <section><div className="en-row"><h2>🍂 Nhiên liệu sinh học</h2><b>{fuel(g)}/{fuelRoom} bánh</b></div>
 <p>Lò khí sinh học đốt 1 bánh mỗi 10 phút và chạy cả ngày lẫn đêm.</p>
 <button disabled={space<5||g.coins<fuelPrice*5} onClick={()=>send('fuel',{count:5})}>Mua 5 bánh · {fuelPrice*5} xu</button>
 <b>♻️ Rác hữu cơ từ Nhà máy tái chế</b><p>Cứ 2 phần rác ủ được 1 bánh. Đang có {waste.organic} phần.</p>
 <button disabled={!organic} onClick={()=>send('brew',{from:'recycle',count:organic})}>{organic?'Ủ '+organic*2+' phần rác · được '+organic+' bánh':space?'Cần ít nhất 2 phần rác hữu cơ':'Kho nhiên liệu đã đầy'}</button>
 <b>🌾 Nông sản dư từ trại</b><p>Cứ 2 nông sản ủ được 1 bánh.</p>
 {i===undefined?<small>Kho trại chưa có nông sản nào đủ 2 phần.</small>:<><GameSelect ariaLabel="Nông sản đem ủ" value={i} options={mine.map(v=>[v,products[v][0]+' '+products[v][1]+' · '+waste.farm[v]])} onChange={pick}/>
 <button disabled={!food} onClick={()=>send('brew',{from:'farm',i,count:food})}>{food?'Ủ '+food*2+' phần · được '+food+' bánh':'Kho nhiên liệu đã đầy'}</button></>}</section></div>
}
export default function Energy(){
 const sound=useGameSounds('energy:sound',{flip,match,win})
 const [s,set]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(''),[notice,tell]=useState('')
 const [mode,choose]=useState('calm'),[tab,show]=useState({noidien:1,ban:2,chuoi:3}[new URLSearchParams(location.search).get('tab')]||0),[at,aim]=useState(0),[now,time]=useState(0)
 const offset=useRef(0),seq=useRef(0),sending=useRef(false),state=useRef(null)
 async function send(op,data={},silent=false){
  if(sending.current)return false
  const id=++seq.current
  if(!silent){sending.current=true;lock(true);warn('');tell('')}
  try{
   const r=await post('energy/'+op,{...data,rev:state.current?.g.rev})
   if(seq.current!==id)return false
   const up=state.current&&level(r.g)>level(state.current.g),lv=level(r.g)
   offset.current=r.now-Date.now();time(r.now);state.current=r;set(r)
   if(r.message)tell(r.message+(up?' · 🎉 Lên cấp '+lv+(openPlots(r.g)>openPlots({xp:20*(lv-2)**2})?', mở thêm ô đất!':''):''))
   if(op!=='sync')sound.play(up||['lamp','wire'].includes(op)?'win':['sell','order','give','build','grow'].includes(op)?'match':'flip')
   return true
  }catch(e){
   if(seq.current===id){
    warn(errorText(e))
    if(e.status===409){sending.current=false;send('sync',{},true)}
   }
   return false
  }finally{if(seq.current===id||!silent){sending.current=false;lock(false)}}
 }
 useEffect(()=>{
  if(!s)return
  const sync=()=>{if(!document.hidden)send('sync',{},true)}
  const poll=setInterval(sync,8000),tick=setInterval(()=>time(Date.now()+offset.current),500)
  document.addEventListener('visibilitychange',sync)
  return ()=>{clearInterval(poll);clearInterval(tick);document.removeEventListener('visibilitychange',sync)}
 },[!!s])
 async function menu(){
  if(!await askUser(s.g.job?.fast?'Quay về màn hình bắt đầu? Khu đang nối được giữ lại nhưng đồng hồ vẫn chạy.':'Quay về màn hình bắt đầu? Các trạm phát và khu đang nối vẫn được giữ lại.'))return
  seq.current++;state.current=null;set(null);warn('');tell('');lock(false);sending.current=false
 }
 if(!s)return <StartScreen path="de-che-nang-luong" disabled={busy} start={()=>{sound.prepare();send('sync')}}>
 <Choices title="Nhịp nối điện" value={mode} onChange={choose} columns={2} options={[['calm','🍃 Thong thả'],['fast','⚡ Nhanh tay']]}/>
 <small>{mode==='fast'?'Mỗi khu có đồng hồ. Kịp giờ được thêm 25% tiền công, trễ giờ không bị phạt.':'Không tính giờ, cứ từ từ xoay từng đoạn dây.'}</small>
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {g,counts,open}=s,lv=level(g),clear=()=>{warn('');tell('')}
 const alert=(error||notice)&&<div className="en-alert" role="status">{error||notice}</div>
 const top=<><ModeButton onClick={menu}>⚙ Đổi chế độ · {mode==='fast'?'Nhanh tay':'Thong thả'}</ModeButton>
 <div className="en-top"><BusinessWallet amount={g.coins} game="energy"/><b>⚡ Cấp {lv}<small>{g.xp}/{nextXp(lv)} kinh nghiệm</small></b><SoundButton sound={sound}/></div></>
 if(g.job)return <main className="en-game">{top}{error&&alert}<Wiring key={g.job.seed+':'+g.job.at} {...{g,now,busy}} hear={k=>sound.play(k)} finish={moves=>{show(1);send('wire',{moves})}}
  drop={async()=>{if(await askUser('Để khu này lại làm sau? Các đoạn dây đã xoay sẽ không được giữ.')){show(1);send('drop')}}}/></main>
 const wait=Object.keys(sources).map(k=>[k,pending(g,counts,k)]),total=wait.reduce((a,[k,n])=>a+(k==='home'?0:n),0),go=k=>{show(k);clear()}
 return <main className="en-game">{top}
 <SegmentedControl className="en-tabs" size="sm" fullWidth ariaLabel="Mục đế chế năng lượng" value={tab} onChange={go} options={tabs.map((t,k)=>[k,t])}/>
 {alert}
 <fieldset className="en-body" disabled={busy}>
 {tab===0&&<div className="en-home"><Scene {...{g,now,at,total}} pick={aim} wire={()=>go(1)} sell={()=>go(2)}/><div className="en-panel"><Plot {...{g,now,at,send}}/>
 <small>Đất mở {openPlots(g)}/9 ô. Nhiên liệu {fuel(g)}/{fuelRoom} bánh. {charge(g)>=room(g)?'Pin đã đầy, hãy bán bớt để trạm chạy tiếp.':'Trạm vẫn làm điện khi bạn đi vắng, tới lúc pin đầy.'}</small></div></div>}
 {tab===1&&<div className="en-panel"><div className="en-row"><h2>🔌 Nơi cần nối điện</h2><b>✨ {g.spark} đốm sáng</b></div>
 <div className="en-places">{wait.map(([k,n])=>{const [icon,name,path,,pay]=sources[k],shut=k!=='home'&&!open.includes(k)
 return shut?<a key={k} href={'/'+path}><span>{icon}</span><b>{name}</b><small>Mở trò này ↗</small></a>
 :<button key={k} disabled={!n} onClick={()=>send('pick',{source:k,fast:mode==='fast'})}><span>{icon}</span><b>{name}</b><small>{k==='home'?'Luôn có việc':n?n+' khu · '+pay+' xu':'Chưa cần nối'}</small></button>})}</div>
 {visitNote(g,'energy')&&<small>{visitNote(g,'energy')}</small>}{decorNote(g,'energy')&&<small>{decorNote(g,'energy')}</small>}
 <small>Các trò làm việc càng nhiều thì càng có nơi cần nối điện. Đã thắp sáng {g.lit} khu, bán {g.sold} số điện, kiếm {g.earned} xu.</small>
 {g.history.length>0&&<div className="en-last">{g.history.slice(0,3).map((v,k)=><span key={k}>{sources[v.source][0]} {'⭐'.repeat(v.stars)} +{v.gain} xu</span>)}</div>}</div>}
 {tab===2&&<Market {...{s,now,send}}/>}
 {tab===3&&<Chain {...{s,send}}/>}
 {tab===4&&<div className="en-two"><section><Street g={g}/><div className="en-row"><b>✨ {g.spark} đốm sáng</b><b>Tiền công +{g.lamps.length*2}%</b></div><p>Mỗi nhà sáng đèn và mỗi sao cho 1 đốm sáng. Mỗi món đèn giúp tiền công nối điện tăng 2%.</p></section>
 <section>{lamps.map(([icon,name,cost],k)=>{const own=g.lamps.includes(k);return <div key={k} className="en-line"><span>{icon}</span><div><b>{name}</b><small>{cost} đốm sáng</small></div><button className="primary" disabled={own||g.spark<cost} onClick={()=>send('lamp',{k})}>{own?'Đã có':'Thắp'}</button></div>})}</section></div>}
 {tab===5&&<div className="en-two">{Object.entries(upgrades).map(([key,[icon,name,text,costs]])=>{const cost=costs[g.up[key]]
 return <div key={key} className="en-line"><span>{icon}</span><div><b>{name} · {g.up[key]}/{costs.length}</b><small>{text}</small></div><button className="primary" disabled={!cost||g.coins<cost} onClick={()=>send('upgrade',{key})}>{cost?cost+' xu':'Tối đa'}</button></div>})}</div>}
 </fieldset></main>
}
