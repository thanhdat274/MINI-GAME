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
import Scene,{clock,carName,steps} from './Scene'
import Gearbox from './Gearbox'
import {Car} from './Cover'
import {hour,mats,sources,sizes,cares,careRoom,careTime,swaps,upgrades,clients,classics,paints,decals,bodyNeed,paintNeed,level,nextXp,room,bays,callCount,slot,slotTime,price,cost,need,enough,pending,phase,span,fee,callNeed,shown} from './rules.mjs'
import './garage.css'

const tabs=['Xưởng','Nhận xe','Đồ nghề','Chuỗi','Xe cổ','Nâng cấp']
// Danh sách đồ nghề cần, loại còn thiếu được tô đỏ.
const Needs=({g,list})=><span className="gx-needs">{list.some(n=>n)?list.map((n,k)=>n>0&&<span key={k} className={g.bag[k]<n?'gx-miss':''} title={mats[k][1]}>{mats[k][0]} <i className="gx-sr">{mats[k][1]}</i>{n}{g.bag[k]<n&&' (có '+g.bag[k]+')'}</span>):'Không tốn đồ nghề'}</span>

function Cars({g,now,work,take}){
 return <div className="gx-panel"><div className="gx-row"><h2>👩‍🔧 Xe trong xưởng</h2><b>{g.cars.length}/{bays(g)} khoang</b></div>
 {g.cars.map(c=>{const at=phase(c,now)
 return <div key={c.id} className="gx-line"><span>{sources[c.source][0]}</span><div><b>{carName(c)}</b><small>{steps[at]}{at==='dry'?' · '+clock(c.until-now):''}{c.stars?' · '+'⭐'.repeat(c.stars):''}{c.who!==undefined?' · cứu hộ':''}</small>{at==='dry'&&<progress aria-label={steps[at]} value={Math.max(0,now-c.at)} max={c.until-c.at}/>}</div>
 {at!=='dry'&&<button className="primary" onClick={()=>work(c,at)}>{at==='fix'?'⚙️ Mở máy':'Nhận '+fee(g,c,c.stars,c.fast)+' xu'}</button>}</div>})}
 {g.cars.length<bays(g)&&<button onClick={take}>➕ Nhận xe mới</button>}
 {visitNote(g,'garage')&&<small>{visitNote(g,'garage')}</small>}{decorNote(g,'garage')&&<small>{decorNote(g,'garage')}</small>}
 {g.wing>0&&<small>🏗️ Xưởng cao tầng {g.wing} · sơn khô nhanh hơn {g.wing*4}%</small>}
 {shown(g)>0&&<small>🏁 {shown(g)} xe cổ trưng bày · tiền công thêm {shown(g)*3}%</small>}
 <small>Đã trả {g.fixed} xe, lắp {g.cogs} bánh răng, kiếm {g.earned} xu.</small>
 {g.history.length>0&&<div className="gx-last">{g.history.slice(0,3).map((v,k)=><span key={k}>{sources[v.source][0]} {'⭐'.repeat(v.stars)} +{v.gain} xu</span>)}</div>}</div>
}
function Jobs({s,now,send}){
 const {g,counts,open}=s,lv=level(g),full=g.cars.length>=bays(g),[from,pick]=useState('home'),[icon,name]=sources[from],left=pending(g,counts,from)
 return <div className="gx-two"><section><h2>🔧 Xe của ai đang hỏng?</h2>
 <div className="gx-places">{Object.entries(sources).map(([k,[icon,name,path]])=>{const n=pending(g,counts,k)
 return k!=='home'&&!open.includes(k)?<a key={k} href={'/'+path}><span>{icon}</span><b>{name}</b><small>Mở trò này ↗</small></a>
 :<button key={k} disabled={!n} aria-pressed={k===from} onClick={()=>pick(k)}><span>{icon}</span><b>{name}</b><small>{k==='home'?'Luôn có xe':n?n+' xe':'Xe còn tốt'}</small></button>})}</div>
 <small>Các trò làm việc càng nhiều thì xe càng hay cần sửa.</small></section>
 <section><div className="gx-row"><h2>{icon} {sources[from][4]} của {name.toLowerCase()}</h2><svg className="gx-mini" viewBox="-62 -94 130 104" aria-hidden="true"><Car source={from} bare={!left}/></svg></div>
 {sizes.slice(0,from==='home'?1:3).map(([label,at],size)=>{const list=need(from,size),ok=enough(g,list)
 return <div key={size} className="gx-line gx-order"><div><b>Sửa {label.toLowerCase()} · khoảng {fee(g,{source:from,size})} xu</b><Needs {...{g,list}}/><small>Rửa và sơn khô {clock(span(g,size))}</small></div>
 <button className="primary" disabled={at>lv||full||!ok||!left} aria-label={'Nhận xe sửa '+label.toLowerCase()} onClick={()=>send('start',{source:from,size})}>{at>lv?'Cấp '+at:full?'Hết khoang':ok?'Nhận xe':'Thiếu đồ'}</button></div>})}
 <h2>📞 Gọi cứu hộ</h2>
 {g.orders.slice(0,callCount(s.pop)).map(o=>{const list=callNeed(o),ok=enough(g,list)
 return <div key={o.seed} className="gx-line gx-order"><div><b>{clients[o.who]} · khoảng {fee(g,{...o,used:list})} xu</b><small>{carName(o)}</small><Needs {...{g,list}}/></div>
 <div className="gx-pair"><button className="primary" disabled={!ok||full} onClick={()=>send('order',{order:o.seed})}>{full?'Hết khoang':ok?'Kéo xe về':'Thiếu đồ'}</button><button disabled={now<g.skip} aria-label={'Đổi cuộc gọi của '+clients[o.who]} onClick={()=>send('skip',{order:o.seed})}>🔄</button></div></div>})}
 <small>{s.pop<30?<a href="/thi-tran-hanh-phuc">Thị trấn đông dân hơn sẽ có thêm cuộc gọi ↗</a>:'Điện thoại reo cả ngày.'}</small></section></div>
}
function Care({s,now,send}){
 const {g,care,open}=s,time=careTime(g)
 return <><p>Bảo dưỡng máy móc cho cơ sở của bạn. Mỗi lần giữ {time/hour} giờ thật, cộng dồn tối đa {careRoom/hour} giờ.</p><div className="gx-two">{Object.entries(cares).map(([key,[icon,name,list,text]])=>{
  const rest=Math.max(0,(care[key]||0)-now),shut=!open.includes(key),top=rest+time>careRoom
  return <div key={key} className="gx-line"><span>{icon}</span><div><b>{name}{rest>0?' · còn '+clock(rest):''}</b><small>{text}</small><Needs {...{g,list}}/>{rest>0&&<progress aria-label={'Bảo dưỡng '+name} value={rest} max={careRoom}/>}</div>
  {shut?<a href={'/'+sources[key][2]}>Mở ↗</a>:<button className="primary" disabled={top||!enough(g,list)} aria-label={'Bảo dưỡng cho '+name} onClick={()=>send('care',{target:key})}>{top?'Còn tốt':enough(g,list)?'🔧 Làm':'Thiếu đồ'}</button>}</div>})}</div></>
}
function Old({g,now,send}){
 const lv=level(g),[at,pick]=useState(-1),v=g.old[at],[paint,color]=useState(0),[decal,stick]=useState(0)
 const openPaint=k=>{pick(k);color(g.old[k].paint);stick(g.old[k].decal)}
 return <><div className="gx-row"><p>Mua xe cũ, sửa máy, gò vỏ rồi sơn lại. Mỗi xe làm xong tăng tiền công 3% mãi mãi.</p><b>{shown(g)}/{classics.length} · +{shown(g)*3}%</b></div>
 {v&&<section className="gx-studio"><svg viewBox="-72 -100 156 116" role="img" aria-label={classics[at][0]+' sơn '+paints[paint][0].toLowerCase()}><ellipse cx="5" cy="3" rx="68" ry="12" fill="#c9cfdb"/><Car classic={at} paint={paints[paint].slice(1)} mark={decals[decal][0]}/></svg>
 <div><h2>🎨 Sơn {classics[at][0].toLowerCase()}</h2><div className="gx-swatch" role="group" aria-label="Màu sơn">{paints.map(([name,c,dark],k)=><button key={k} aria-label={name} title={name} aria-pressed={paint===k} style={{background:c,borderColor:dark}} onClick={()=>color(k)}>{paint===k?'✓':''}</button>)}</div>
 <div className="gx-swatch" role="group" aria-label="Hình dán">{decals.map(([icon,name],k)=><button key={k} aria-label={name} aria-pressed={decal===k} onClick={()=>stick(k)}>{icon||'—'}</button>)}</div><Needs {...{g,list:paintNeed}}/>
 <div className="gx-pair"><button className="primary" disabled={!enough(g,paintNeed)} onClick={async()=>{if(await send('paint',{k:at,paint,decal}))pick(-1)}}>{enough(g,paintNeed)?'🎨 Phun sơn':'Thiếu sơn'}</button><button onClick={()=>pick(-1)}>Thôi</button></div></div></section>}
 <div className="gx-album">{classics.map(([name,cost,need],k)=>{const c=g.old[k],ready=c?.step===2&&now>=c.until,list=bodyNeed(k)
 return <section key={k}><svg viewBox="-72 -98 156 112" aria-hidden="true"><ellipse cx="5" cy="3" rx="66" ry="11" fill={c?.step===3?'#ffe08a':'#c9cfdb'}/><g opacity={c?1:.55}><Car classic={k} bare={c?.step!==3} paint={c?.step===3?paints[c.paint].slice(1):undefined} mark={c?.step===3?decals[c.decal][0]:''}/></g></svg>
 <b>{name}</b>
 {!c&&<button className="primary" disabled={lv<need||g.coins<cost} aria-label={'Mua '+name.toLowerCase()} onClick={()=>send('tow',{k})}>{lv<need?'Cấp '+need:cost+' xu'}</button>}
 {c?.step===0&&<button className="primary" aria-label={'Mở máy '+name.toLowerCase()} onClick={()=>send('lift',{k})}>⚙️ Sửa máy</button>}
 {c?.step===1&&<><Needs {...{g,list}}/><button className="primary" disabled={!enough(g,list)} aria-label={'Gò vỏ '+name.toLowerCase()} onClick={()=>send('body',{k})}>{enough(g,list)?'🔨 Gò vỏ':'Thiếu đồ'}</button></>}
 {c?.step===2&&!ready&&<small>🔨 Đang gò vỏ · {clock(c.until-now)}</small>}
 {(ready||c?.step===3)&&<button className={ready?'primary':''} aria-label={'Sơn '+name.toLowerCase()} onClick={()=>openPaint(k)}>🎨 {ready?'Chọn màu':'Sơn lại'}</button>}</section>})}</div></>
}
function Shop({s,now,send}){
 const {g,green,open}=s,[count,many]=useState(5)
 return <div className="gx-two"><section><div className="gx-row"><h2>🧰 Mua đồ nghề</h2><b>Mỗi loại chứa {room(g)}</b></div>
 <SegmentedControl size="sm" fullWidth ariaLabel="Số lượng mua" value={count} onChange={many} options={[5,10,20].map(n=>[n,n+' phần'])}/>
 {mats.map(([icon,name,base],k)=>{const p=price(k,now),c=cost(g,k,count,now),fit=g.bag[k]+count<=room(g)
 return <div key={k} className="gx-line"><span>{icon}</span><div><b>{name} · {g.bag[k]}</b><small>{p} xu một phần{p<base?' · ▼ đang rẻ':p>base?' · ▲ đang đắt':''}</small></div><button className="primary" disabled={!fit||g.coins<c} aria-label={'Mua '+count+' '+name.toLowerCase()} onClick={()=>send('buy',{k,count})}>{fit?c+' xu':'Hết chỗ'}</button></div>})}
 <small>Giá đổi sau {clock((slot(now)+1)*slotTime-now)}.</small></section>
 <section><h2>♻️ Đổi hàng tái chế</h2><p>Hàng xanh trong kho Nhà máy tái chế đổi được thành đồ nghề, không tốn xu.</p>
 {swaps.map(([i,to,n],k)=>{const fit=g.bag[to]+n<=room(g);return <div key={k} className="gx-line"><span>{wares[i][0]}</span><div><b>{wares[i][1]} · {green[k]}</b><small>1 món đổi {n} {mats[to][1].toLowerCase()} {mats[to][0]}</small></div><button className="primary" disabled={!green[k]||!fit} aria-label={'Đổi '+wares[i][1].toLowerCase()} onClick={()=>send('swap',{k,count:1})}>{fit?'Đổi 1':'Hết chỗ'}</button></div>})}
 {!open.includes('recycle')&&<a href="/nha-may-tai-che">Mở Nhà máy tái chế ↗</a>}</section></div>
}
export default function Garage(){
 const sound=useGameSounds('garage:sound',{flip,match,win})
 const [s,set]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(''),[notice,tell]=useState('')
 const [mode,choose]=useState('calm'),[tab,show]=useState({nhanxe:1,donghe:2,chuoi:3,xeco:4}[new URLSearchParams(location.search).get('tab')]||0),[now,time]=useState(0)
 const offset=useRef(0),seq=useRef(0),sending=useRef(false),state=useRef(null)
 async function send(op,data={},silent=false){
  if(sending.current)return false
  const id=++seq.current
  if(!silent){sending.current=true;lock(true);warn('');tell('')}
  try{
   const r=await post('garage/'+op,{...data,rev:state.current?.g.rev})
   if(seq.current!==id)return false
   const up=state.current&&level(r.g)>level(state.current.g)
   offset.current=r.now-Date.now();time(r.now);state.current=r;set(r)
   if(r.message)tell(r.message+(up?' · 🎉 Lên cấp '+level(r.g):''))
   if(op!=='sync')sound.play(up||['hand','paint'].includes(op)?'win':['gear','start','order','swap','care'].includes(op)?'match':'flip')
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
  if(!await askUser(s.g.open?.fast?'Quay về màn hình bắt đầu? Hộp máy đang lắp được giữ lại nhưng đồng hồ vẫn chạy.':'Quay về màn hình bắt đầu? Các xe đang sửa vẫn được giữ lại.'))return
  seq.current++;state.current=null;set(null);warn('');tell('');lock(false);sending.current=false
 }
 if(!s)return <StartScreen path="gara-o-to" disabled={busy} start={()=>{sound.prepare();send('sync')}}>
 <Choices title="Nhịp lắp máy" value={mode} onChange={choose} columns={2} options={[['calm','🍃 Thong thả'],['fast','⚡ Nhanh tay']]}/>
 <small>{mode==='fast'?'Mỗi hộp máy có đồng hồ. Kịp giờ được thêm 25% tiền, trễ giờ không bị phạt.':'Không tính giờ, cứ từ từ lắp từng bánh răng.'}</small>
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {g}=s,lv=level(g),go=k=>{show(k);warn('');tell('')}
 const alert=(error||notice)&&<div className="gx-alert" role="status">{error||notice}</div>
 const top=<><ModeButton onClick={menu}>⚙ Đổi chế độ · {mode==='fast'?'Nhanh tay':'Thong thả'}</ModeButton>
 <div className="gx-top"><BusinessWallet amount={g.coins} game="garage"/><b>🚗 Cấp {lv}<small>{g.xp}/{nextXp(lv)} kinh nghiệm</small></b><SoundButton sound={sound}/></div></>
 if(g.open)return <main className="gx-game">{top}{error&&alert}<Gearbox key={(g.open.id??'old'+g.open.old)+':'+g.open.at} {...{g,now,busy}} hear={k=>sound.play(k)} finish={put=>{show(g.open.old===undefined?0:4);send('gear',{put})}} later={()=>send('later')}/></main>
 const work=(v,at)=>at==='fix'?send('lift',{id:v.id,fast:mode==='fast'}):at==='done'?send('hand',{id:v.id}):tell(steps[at]+', còn '+clock(v.until-now)+'.')
 return <main className="gx-game">{top}
 <SegmentedControl className="gx-tabs" size="sm" fullWidth ariaLabel="Mục gara ô tô" value={tab} onChange={go} options={tabs.map((t,k)=>[k,t])}/>
 {alert}
 <fieldset className="gx-body" disabled={busy}>
 {tab===0&&<div className="gx-home"><Scene {...{g,now,work}} take={()=>go(1)}/><Cars {...{g,now,work}} take={()=>go(1)}/></div>}
 {tab===1&&<Jobs {...{s,now,send}}/>}
 {tab===2&&<Shop {...{s,now,send}}/>}
 {tab===3&&<Care {...{s,now,send}}/>}
 {tab===4&&<Old {...{g,now,send}}/>}
 {tab===5&&<div className="gx-two">{Object.entries(upgrades).map(([key,[icon,name,text,costs]])=>{const c=costs[g.up[key]]
 return <div key={key} className="gx-line"><span>{icon}</span><div><b>{name} · {g.up[key]}/{costs.length}</b><small>{text}</small></div><button className="primary" disabled={!c||g.coins<c} onClick={()=>send('upgrade',{key})}>{c?c+' xu':'Tối đa'}</button></div>})}</div>}
 </fieldset></main>
}
