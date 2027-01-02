import React,{useState,useEffect,useRef} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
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
import {wares} from '../tailor/clothes.mjs'
import Scene,{clock,siteName,steps} from './Scene'
import Blueprint from './Blueprint'
import {Building} from './Cover'
import {mats,sources,sizes,wings,topWing,wingNeed,wingLevel,swaps,upgrades,clients,level,nextXp,room,yards,tenderCount,slot,slotTime,price,cost,need,enough,pending,phase,span,fee,tenderNeed} from './rules.mjs'
import './build.css'

const tabs=['Xây nhà','Nhận việc','Vật liệu','Chuỗi','Khu mẫu','Nâng cấp']
// Danh sách vật liệu cần, loại còn thiếu được tô đỏ.
const Needs=({g,list})=><span className="cx-needs">{list.some(n=>n)?list.map((n,k)=>n>0&&<span key={k} className={g.bag[k]<n?'cx-miss':''} title={mats[k][1]}>{mats[k][0]} <i className="cx-sr">{mats[k][1]}</i>{n}{g.bag[k]<n&&' (có '+g.bag[k]+')'}</span>):'Không tốn vật liệu'}</span>

function Sites({g,now,work,take}){
 return <div className="cx-panel"><div className="cx-row"><h2>👷 Việc đang làm</h2><b>{g.sites.length}/{yards(g)} lô</b></div>
 {g.sites.map(s=>{const at=phase(s,now),busy=at==='base'||at==='trim'
 return <div key={s.id} className="cx-line"><span>{sources[s.source][0]}</span><div><b>{siteName(s)}</b><small>{steps[at]}{busy?' · '+clock(s.until-now):''}{s.stars?' · '+'⭐'.repeat(s.stars):''}{s.who!==undefined?' · gói thầu':''}</small>{busy&&<progress aria-label={steps[at]} value={Math.max(0,now-s.at)} max={s.until-s.at}/>}</div>
 {!busy&&<button className="primary" onClick={()=>work(s,at)}>{at==='plan'?'📐 Dựng khối':'Nhận '+fee(g,s,s.stars,s.fast)+' xu'}</button>}</div>})}
 {g.sites.length<yards(g)&&<button onClick={take}>➕ Nhận công trình mới</button>}
 {visitNote(g,'build')&&<small>{visitNote(g,'build')}</small>}{decorNote(g,'build')&&<small>{decorNote(g,'build')}</small>}
 {g.care>now&&<small>🔧 Cần cẩu vừa bảo dưỡng · thợ làm nhanh hơn 12% trong {clock(g.care-now)}</small>}
 <small>Đã bàn giao {g.built} công trình, xếp {g.bricks} khối, kiếm {g.earned} xu.</small>
 {g.history.length>0&&<div className="cx-last">{g.history.slice(0,3).map((v,k)=><span key={k}>{sources[v.source][0]} {'⭐'.repeat(v.stars)} +{v.gain} xu</span>)}</div>}</div>
}
function Jobs({s,now,send}){
 const {g,counts,open}=s,lv=level(g),full=g.sites.length>=yards(g),[from,pick]=useState('home'),[icon,name]=sources[from],left=pending(g,counts,from)
 return <div className="cx-two"><section><h2>🏠 Ai đang cần xây?</h2>
 <div className="cx-places">{Object.entries(sources).map(([k,[icon,name,path]])=>{const n=pending(g,counts,k)
 return k!=='home'&&!open.includes(k)?<a key={k} href={'/'+path}><span>{icon}</span><b>{name}</b><small>Mở trò này ↗</small></a>
 :<button key={k} disabled={!n} aria-pressed={k===from} onClick={()=>pick(k)}><span>{icon}</span><b>{name}</b><small>{k==='home'?'Luôn có việc':n?n+' đơn':'Chưa cần xây'}</small></button>})}</div>
 <small>Các trò làm việc càng nhiều thì càng có thêm đơn đặt xây.</small></section>
 <section><h2>{icon} {sources[from][4]} cho {name.toLowerCase()}</h2>
 {sizes.slice(0,from==='home'?1:3).map(([label,at],size)=>{const list=need(from,size),ok=enough(g,list)
 return <div key={size} className="cx-line cx-order"><div><b>{label} · khoảng {fee(g,{source:from,size})} xu</b><Needs {...{g,list}}/><small>Làm móng {clock(span(g,size,now))}, hoàn thiện {clock(span(g,size,now))}</small></div>
 <button className="primary" disabled={at>lv||full||!ok||!left} aria-label={'Khởi công cỡ '+label.toLowerCase()} onClick={()=>send('start',{source:from,size})}>{at>lv?'Cấp '+at:full?'Hết lô':ok?'Khởi công':'Thiếu đồ'}</button></div>})}
 <h2>📋 Gói thầu</h2>
 {g.orders.slice(0,tenderCount(s.pop)).map(o=>{const list=tenderNeed(o),ok=enough(g,list)
 return <div key={o.seed} className="cx-line cx-order"><div><b>{clients[o.who]} · khoảng {fee(g,{...o,used:list})} xu</b><small>{siteName(o)}</small><Needs {...{g,list}}/></div>
 <div className="cx-pair"><button className="primary" disabled={!ok||full} onClick={()=>send('order',{order:o.seed})}>{full?'Hết lô':ok?'Nhận thầu':'Thiếu đồ'}</button><button disabled={now<g.skip} aria-label={'Đổi gói thầu của '+clients[o.who]} onClick={()=>send('skip',{order:o.seed})}>🔄</button></div></div>})}
 <small>{s.pop<30?<a href="/thi-tran-hanh-phuc">Thị trấn đông dân hơn sẽ có thêm gói thầu ↗</a>:'Khách quen đang rất đông.'}</small></section></div>
}
function Shop({s,now,send}){
 const {g,green,open}=s,[count,many]=useState(5)
 return <div className="cx-two"><section><div className="cx-row"><h2>🧱 Mua vật liệu</h2><b>Mỗi loại chứa {room(g)}</b></div>
 <SegmentedControl size="sm" fullWidth ariaLabel="Số lượng mua" value={count} onChange={many} options={[5,10,20].map(n=>[n,n+' phần'])}/>
 {mats.map(([icon,name,base],k)=>{const p=price(k,now),c=cost(g,k,count,now),fit=g.bag[k]+count<=room(g)
 return <div key={k} className="cx-line"><span>{icon}</span><div><b>{name} · {g.bag[k]}</b><small>{p} xu một phần{p<base?' · ▼ đang rẻ':p>base?' · ▲ đang đắt':''}</small></div><button className="primary" disabled={!fit||g.coins<c} aria-label={'Mua '+count+' '+name.toLowerCase()} onClick={()=>send('buy',{k,count})}>{fit?c+' xu':'Hết chỗ'}</button></div>})}
 <small>Giá đổi sau {clock((slot(now)+1)*slotTime-now)}.</small></section>
 <section><h2>♻️ Đổi hàng tái chế</h2><p>Hàng xanh trong kho Nhà máy tái chế đổi được thành vật liệu, không tốn xu.</p>
 {swaps.map(([i,to,n],k)=>{const fit=g.bag[to]+n<=room(g);return <div key={k} className="cx-line"><span>{wares[i][0]}</span><div><b>{wares[i][1]} · {green[k]}</b><small>1 món đổi {n} {mats[to][1].toLowerCase()} {mats[to][0]}</small></div><button className="primary" disabled={!green[k]||!fit} aria-label={'Đổi '+wares[i][1].toLowerCase()} onClick={()=>send('swap',{k,count:1})}>{fit?'Đổi 1':'Hết chỗ'}</button></div>})}
 {!open.includes('recycle')&&<a href="/nha-may-tai-che">Mở Nhà máy tái chế ↗</a>}</section></div>
}
export default function Build(){
 const sound=useGameSounds('build:sound',{flip,match,win})
 const [s,set]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(''),[notice,tell]=useState('')
 const [mode,choose]=useState('calm'),[tab,show]=useState({nhanviec:1,vatlieu:2,chuoi:3}[new URLSearchParams(location.search).get('tab')]||0),[now,time]=useState(0)
 const offset=useRef(0),seq=useRef(0),sending=useRef(false),state=useRef(null)
 async function send(op,data={},silent=false){
  if(sending.current)return false
  const id=++seq.current
  if(!silent){sending.current=true;lock(true);warn('');tell('')}
  try{
   const r=await post('build/'+op,{...data,rev:state.current?.g.rev})
   if(seq.current!==id)return false
   const up=state.current&&level(r.g)>level(state.current.g)
   offset.current=r.now-Date.now();time(r.now);state.current=r;set(r)
   if(r.message)tell(r.message+(up?' · 🎉 Lên cấp '+level(r.g):''))
   if(op!=='sync')sound.play(up||['hand','wing'].includes(op)?'win':['plan','start','order','swap'].includes(op)?'match':'flip')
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
  if(!await askUser(s.g.open?.fast?'Quay về màn hình bắt đầu? Bản vẽ đang dựng được giữ lại nhưng đồng hồ vẫn chạy.':'Quay về màn hình bắt đầu? Các công trình đang xây vẫn được giữ lại.'))return
  seq.current++;state.current=null;set(null);warn('');tell('');lock(false);sending.current=false
 }
 if(!s)return <StartScreen path="cong-ty-xay-dung" disabled={busy} start={()=>{sound.prepare();send('sync')}}>
 <Choices title="Nhịp dựng khối" value={mode} onChange={choose} columns={2} options={[['calm','🍃 Thong thả'],['fast','⚡ Nhanh tay']]}/>
 <small>{mode==='fast'?'Mỗi bản vẽ có đồng hồ. Kịp giờ được thêm 25% tiền, trễ giờ không bị phạt.':'Không tính giờ, cứ từ từ xếp từng khối.'}</small>
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {g,floors,open}=s,lv=level(g),go=k=>{show(k);warn('');tell('')}
 const alert=(error||notice)&&<div className="cx-alert" role="status">{error||notice}</div>
 const top=<><ModeButton onClick={menu}>⚙ Đổi chế độ · {mode==='fast'?'Nhanh tay':'Thong thả'}</ModeButton>
 <div className="cx-top"><BusinessWallet amount={g.coins} game="build"/><b>🏗️ Cấp {lv}<small>{g.xp}/{nextXp(lv)} kinh nghiệm</small></b><SoundButton sound={sound}/></div></>
 if(g.open)return <main className="cx-game">{top}{error&&alert}<Blueprint key={g.open.id+':'+g.open.at} {...{g,now,busy}} hear={k=>sound.play(k)} finish={cells=>{show(0);send('plan',{cells})}} later={()=>{show(0);send('later')}}/></main>
 const work=(v,at)=>at==='plan'?send('draw',{id:v.id,fast:mode==='fast'}):at==='done'?send('hand',{id:v.id}):tell(steps[at]+', còn '+clock(v.until-now)+'.')
 const kinds=Object.keys(g.album).length
 return <main className="cx-game">{top}
 <SegmentedControl className="cx-tabs" size="sm" fullWidth ariaLabel="Mục công ty xây dựng" value={tab} onChange={go} options={tabs.map((t,k)=>[k,t])}/>
 {alert}
 <fieldset className="cx-body" disabled={busy}>
 {tab===0&&<div className="cx-home"><Scene {...{g,now,work}} take={()=>go(1)}/><Sites {...{g,now,work}} take={()=>go(1)}/></div>}
 {tab===1&&<Jobs {...{s,now,send}}/>}
 {tab===2&&<Shop {...{s,now,send}}/>}
 {tab===3&&<><p>Xây thêm tầng cho cơ sở của bạn. Mỗi cơ sở tối đa {topWing} tầng, tác dụng giữ mãi.</p><div className="cx-two">{Object.entries(wings).map(([key,[icon,name,,text]])=>{
  const at=floors[key],top=at>=topWing,list=top?[]:wingNeed(key,at),shut=!open.includes(key),low=!top&&wingLevel(at)>lv
  return <div key={key} className="cx-line"><span>{icon}</span><div><b>{name} · tầng {at}/{topWing}</b><small>{text}</small>{!top&&<Needs {...{g,list}}/>}</div>
  {shut?<a href={'/'+sources[key][2]}>Mở ↗</a>:<button className="primary" disabled={top||low||!enough(g,list)} aria-label={'Xây thêm tầng cho '+name} onClick={()=>send('wing',{target:key})}>{top?'Cao nhất':low?'Cấp '+wingLevel(at):'🏗️ Xây'}</button>}</div>})}</div></>}
 {tab===4&&<><div className="cx-row"><p>Mỗi loại nhà bàn giao lần đầu được dựng ở đây và tăng tiền công 1%.</p><b>{kinds}/40 · +{kinds}%</b></div><div className="cx-album">{Object.entries(sources).map(([key,[icon,,,,name]])=><section key={key}><b>{icon} {name}</b>
  <svg viewBox={key==='home'?'0 0 100 112':'0 0 300 142'} role="img" aria-label={name+': '+sizes.slice(0,key==='home'?1:3).map((v,k)=>'cỡ '+v[0].toLowerCase()+(g.album[key+k]?' '+g.album[key+k]+' sao':' chưa có')).join(', ')}>
  {sizes.slice(0,key==='home'?1:3).map((_,k)=>{const star=g.album[key+k];return <g key={k} transform={`translate(${50+k*100} ${key==='home'?78:106})`}><path d="M-46 0L0 23L46 0L0 -23Z" fill={star?'#9ad481':'#c9cfdb'}/>{star?<Building source={key} size={k}/>:<text y="9" textAnchor="middle" fontSize="26" fontWeight="800" fill="#6a7188">?</text>}<text y="33" textAnchor="middle" fontSize="13">{'⭐'.repeat(star||0)}</text></g>})}</svg></section>)}</div></>}
 {tab===5&&<div className="cx-two">{Object.entries(upgrades).map(([key,[icon,name,text,costs]])=>{const c=costs[g.up[key]]
 return <div key={key} className="cx-line"><span>{icon}</span><div><b>{name} · {g.up[key]}/{costs.length}</b><small>{text}</small></div><button className="primary" disabled={!c||g.coins<c} onClick={()=>send('upgrade',{key})}>{c?c+' xu':'Tối đa'}</button></div>})}</div>}
 </fieldset></main>
}
