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
import BusinessWallet from '../BusinessWallet'
import {wares} from '../tailor/clothes.mjs'
import Scene,{clock,planeName,steps} from './Scene'
import Cabin from './Cabin'
import {Plane,Cloud,livery} from './Cover'
import {visits,visitMax} from './visit.mjs'
import {decorNote} from '../furniture/decor.mjs'
import {mats,sources,sizes,tours,tourSize,tourRoom,swaps,upgrades,clients,routes,paints,decals,tripNeed,paintNeed,level,nextXp,room,bays,callCount,slot,slotTime,price,cost,need,enough,pending,phase,span,fee,callNeed,shown} from './rules.mjs'
import './airport.css'

const tabs=['Sân bay','Phòng vé','Đồ dùng','Chuỗi','Đường bay','Nâng cấp']
// Danh sách đồ dùng cần, loại còn thiếu được tô đỏ.
const Needs=({g,list})=><span className="ap-needs">{list.some(n=>n)?list.map((n,k)=>n>0&&<span key={k} className={g.bag[k]<n?'ap-miss':''} title={mats[k][1]}>{mats[k][0]} <i className="ap-sr">{mats[k][1]}</i>{n}{g.bag[k]<n&&' (có '+g.bag[k]+')'}</span>):'Không tốn đồ dùng'}</span>

function Flights({g,now,work,take}){
 return <div className="ap-panel"><div className="ap-row"><h2>🛫 Bảng chuyến bay</h2><b>{g.planes.length}/{bays(g)} cổng</b></div>
 {g.planes.map(c=>{const at=phase(c,now)
 return <div key={c.id} className="ap-line"><span>{sources[c.source][0]}</span><div><b>{planeName(c)}</b><small>{steps[at]}{at==='fly'?' · '+clock(c.until-now):''}{c.stars?' · '+'⭐'.repeat(c.stars):''}{c.who!==undefined?' · '+clients[c.who]+' bao cả chuyến':''}</small>{at==='fly'&&<progress aria-label={steps[at]} value={Math.max(0,now-c.at)} max={c.until-c.at}/>}</div>
 {at!=='fly'&&<button className="primary" onClick={()=>work(c,at)}>{at==='seat'?'💺 Xếp chỗ':'Nhận '+fee(g,c,c.stars,c.fast)+' xu'}</button>}</div>})}
 {g.planes.length<bays(g)&&<button onClick={take}>➕ Nhận chuyến mới</button>}
 {g.care>now&&<small>🔧 Gara vừa bảo dưỡng xe kéo · bay nhanh hơn 12%, còn {clock(g.care-now)}</small>}
 {g.wing>0&&<small>🏗️ Nhà ga cao tầng {g.wing} · bay nhanh hơn {g.wing*4}%</small>}
 {decorNote(g,'airport')&&<small>{decorNote(g,'airport')}</small>}
 {shown(g)>0&&<small>💌 {shown(g)} bưu thiếp · tiền công thêm {shown(g)*3}%</small>}
 <small>Đã đón {g.flown} chuyến, xếp chỗ {g.seated} khách, kiếm {g.earned} xu.</small>
 {g.history.length>0&&<div className="ap-last">{g.history.slice(0,3).map((v,k)=><span key={k}>{sources[v.source][0]} {'⭐'.repeat(v.stars)} +{v.gain} xu</span>)}</div>}</div>
}
function Jobs({s,now,send}){
 const {g,counts,open}=s,lv=level(g),full=g.planes.length>=bays(g),[from,pick]=useState('home'),[icon]=sources[from],left=pending(g,counts,from)
 return <div className="ap-two"><section><h2>🎫 Ai đang muốn đi máy bay?</h2>
 <div className="ap-places">{Object.entries(sources).map(([k,[icon,name,path]])=>{const n=pending(g,counts,k)
 return k!=='home'&&!open.includes(k)?<a key={k} href={'/'+path}><span>{icon}</span><b>{name}</b><small>Mở trò này ↗</small></a>
 :<button key={k} disabled={!n} aria-pressed={k===from} onClick={()=>pick(k)}><span>{icon}</span><b>{name}</b><small>{k==='home'?'Luôn có khách':n?n+' đoàn':'Chưa có ai'}</small></button>})}</div>
 <small>Các trò làm việc càng nhiều thì càng có đoàn đặt vé.</small></section>
 <section><div className="ap-row"><h2>{icon} {sources[from][4]}</h2><svg className="ap-mini" viewBox="-74 -88 148 98" aria-hidden="true"><Plane c={livery[from]} mark={icon}/></svg></div>
 {sizes.slice(0,from==='home'?1:3).map(([label,at],size)=>{const list=need(from,size),ok=enough(g,list)
 return <div key={size} className="ap-line ap-order"><div><b>Máy bay {label.toLowerCase()} · khoảng {fee(g,{source:from,size})} xu</b><Needs {...{g,list}}/><small>{[6,10,15][size]} khách · bay {clock(span(g,size,now))}</small></div>
 <button className="primary" disabled={at>lv||full||!ok||!left} aria-label={'Nhận máy bay '+label.toLowerCase()} onClick={()=>send('start',{source:from,size})}>{at>lv?'Cấp '+at:full?'Hết cổng':ok?'Nhận chuyến':'Thiếu đồ'}</button></div>})}
 <h2>🎉 Bao cả máy bay</h2>
 {g.orders.slice(0,callCount(s.pop)).map(o=>{const list=callNeed(o),ok=enough(g,list)
 return <div key={o.seed} className="ap-line ap-order"><div><b>{clients[o.who]} · khoảng {fee(g,{...o,used:list})} xu</b><small>Đi cùng {sources[o.source][4].toLowerCase()} · máy bay {sizes[o.size][0].toLowerCase()}</small><Needs {...{g,list}}/></div>
 <div className="ap-pair"><button className="primary" disabled={!ok||full} onClick={()=>send('order',{order:o.seed})}>{full?'Hết cổng':ok?'Nhận bao':'Thiếu đồ'}</button><button disabled={now<g.skip} aria-label={'Đổi lời đặt của '+clients[o.who]} onClick={()=>send('skip',{order:o.seed})}>🔄</button></div></div>})}
 <small>{s.pop<30?<a href="/thi-tran-hanh-phuc">Thị trấn đông dân hơn sẽ có thêm lời đặt ↗</a>:'Phòng vé đông khách cả ngày.'}</small></section></div>
}
function Tours({s,send}){
 const {g,tour,open}=s
 return <><p>Đưa đoàn khách du lịch tới cơ sở của bạn. Mỗi lượt ghé được thêm xu khi bạn làm việc ở đó, chờ tối đa {visitMax} đoàn.</p><div className="ap-two">{Object.entries(tours).map(([key,[icon,name,list]])=>{
  const left=tour[key],shut=!open.includes(key),top=left+tourSize(g,key)>tourRoom(g,key)
  return <div key={key} className="ap-line"><span>{icon}</span><div><b>{name}{left>0?' · còn '+left+' lượt':''}</b><small>{tourSize(g,key)} lượt · {visits[key][2]} thêm {visits[key][1]} xu</small><Needs {...{g,list}}/>{left>0&&<progress aria-label={'Khách ở '+name} value={left} max={tourRoom(g,key)}/>}</div>
  {shut?<a href={'/'+sources[key][2]}>Mở ↗</a>:<button className="primary" disabled={top||!enough(g,list)} aria-label={'Đưa khách tới '+name} onClick={()=>send('tour',{target:key})}>{top?'Đang đông':enough(g,list)?'🚩 Đưa đi':'Thiếu đồ'}</button>}</div>})}</div></>
}
function Lanes({g,now,send,fast}){
 const lv=level(g),[at,pick]=useState(-1),v=g.lanes[at],[paint,color]=useState(0),[decal,stick]=useState(0)
 const openPaint=k=>{pick(k);color(g.lanes[k].paint);stick(g.lanes[k].decal)}
 const Card=({k,paint,mark})=><><circle cx="112" cy="18" r="10" fill="#ffdc5a"/><Cloud x={30} y={24} s={.5}/><Cloud x={88} y={34} s={.45}/><path d="M0 88Q40 72 80 82T140 78V100H0Z" fill="#a9de8f"/><text x="110" y="86" textAnchor="middle" fontSize="38">{routes[k][0]}</text><g transform="translate(50 68) rotate(-8) scale(.66)"><Plane c={paints[paint].slice(1)} mark={mark} fly/></g></>
 return <><div className="ap-row"><p>Mở đường bay, xếp chỗ chuyến khai trương, chờ bay về rồi sơn máy bay. Mỗi bưu thiếp tăng tiền công 3% mãi mãi.</p><b>{shown(g)}/{routes.length} · +{shown(g)*3}%</b></div>
 {v&&<section className="ap-studio"><svg viewBox="-74 -88 148 100" role="img" aria-label={'Máy bay đi '+routes[at][1]+' sơn '+paints[paint][0].toLowerCase()}><Plane c={paints[paint].slice(1)} mark={decals[decal][0]}/></svg>
 <div><h2>🎨 Sơn máy bay đi {routes[at][1]}</h2><div className="ap-swatch" role="group" aria-label="Màu sơn">{paints.map(([name,c,dark],k)=><button key={k} aria-label={name} title={name} aria-pressed={paint===k} style={{background:c,borderColor:dark}} onClick={()=>color(k)}>{paint===k?'✓':''}</button>)}</div>
 <div className="ap-swatch" role="group" aria-label="Hình dán">{decals.map(([icon,name],k)=><button key={k} aria-label={name} aria-pressed={decal===k} onClick={()=>stick(k)}>{icon||'—'}</button>)}</div><Needs {...{g,list:paintNeed}}/>
 <div className="ap-pair"><button className="primary" disabled={!enough(g,paintNeed)} onClick={async()=>{if(await send('paint',{k:at,paint,decal}))pick(-1)}}>{enough(g,paintNeed)?'🎨 Sơn và lấy bưu thiếp':'Thiếu đồ'}</button><button onClick={()=>pick(-1)}>Thôi</button></div></div></section>}
 <div className="ap-album">{routes.map(([,name,cost,at],k)=>{const c=g.lanes[k],ready=c?.step===2&&now>=c.until,list=tripNeed(k)
 return <section key={k} className={c?.step===3?'ap-card':''}><svg viewBox="0 0 140 100" aria-hidden="true"><rect width="140" height="100" rx="8" fill="#bfe6fb"/><g opacity={c?1:.55}><Card k={k} paint={c?c.paint:7} mark={c?.step===3?decals[c.decal][0]:''}/></g></svg>
 <b>{name}</b>
 {!c&&<button className="primary" disabled={lv<at||g.coins<cost} aria-label={'Mở đường bay '+name} onClick={()=>send('open',{k})}>{lv<at?'Cấp '+at:cost+' xu'}</button>}
 {c?.step===0&&<button className="primary" aria-label={'Xếp chỗ đi '+name} onClick={()=>send('board',{k,fast})}>💺 Xếp chỗ</button>}
 {c?.step===1&&<><Needs {...{g,list}}/><button className="primary" disabled={!enough(g,list)} aria-label={'Cất cánh đi '+name} onClick={()=>send('trip',{k})}>{enough(g,list)?'🛫 Cất cánh':'Thiếu đồ'}</button></>}
 {c?.step===2&&!ready&&<small>✈️ Đang bay · {clock(c.until-now)}</small>}
 {(ready||c?.step===3)&&<button className={ready?'primary':''} aria-label={'Sơn máy bay đi '+name} onClick={()=>openPaint(k)}>🎨 {ready?'Chọn màu':'Sơn lại'}</button>}</section>})}</div></>
}
function Shop({s,now,send}){
 const {g,green,open}=s,[count,many]=useState(5)
 return <div className="ap-two"><section><div className="ap-row"><h2>🧳 Mua đồ dùng</h2><b>Mỗi loại chứa {room(g)}</b></div>
 <SegmentedControl size="sm" fullWidth ariaLabel="Số lượng mua" value={count} onChange={many} options={[5,10,20].map(n=>[n,n+' phần'])}/>
 {mats.map(([icon,name,base],k)=>{const p=price(k,now),c=cost(g,k,count,now),fit=g.bag[k]+count<=room(g)
 return <div key={k} className="ap-line"><span>{icon}</span><div><b>{name} · {g.bag[k]}</b><small>{p} xu một phần{p<base?' · ▼ đang rẻ':p>base?' · ▲ đang đắt':''}</small></div><button className="primary" disabled={!fit||g.coins<c} aria-label={'Mua '+count+' '+name.toLowerCase()} onClick={()=>send('buy',{k,count})}>{fit?c+' xu':'Hết chỗ'}</button></div>})}
 <small>Giá đổi sau {clock((slot(now)+1)*slotTime-now)}.</small></section>
 <section><h2>♻️ Đổi hàng tái chế</h2><p>Hàng xanh trong kho Nhà máy tái chế đổi được thành đồ dùng, không tốn xu.</p>
 {swaps.map(([i,to,n],k)=>{const fit=g.bag[to]+n<=room(g);return <div key={k} className="ap-line"><span>{wares[i][0]}</span><div><b>{wares[i][1]} · {green[k]}</b><small>1 món đổi {n} {mats[to][1].toLowerCase()} {mats[to][0]}</small></div><button className="primary" disabled={!green[k]||!fit} aria-label={'Đổi '+wares[i][1].toLowerCase()} onClick={()=>send('swap',{k,count:1})}>{fit?'Đổi 1':'Hết chỗ'}</button></div>})}
 {!open.includes('recycle')&&<a href="/nha-may-tai-che">Mở Nhà máy tái chế ↗</a>}</section></div>
}
export default function Airport(){
 const sound=useGameSounds('airport:sound',{flip,match,win})
 const [s,set]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(''),[notice,tell]=useState('')
 const [mode,choose]=useState('calm'),[tab,show]=useState({phongve:1,dodung:2,chuoi:3,duongbay:4}[new URLSearchParams(location.search).get('tab')]||0),[now,time]=useState(0)
 const offset=useRef(0),seq=useRef(0),sending=useRef(false),state=useRef(null)
 async function send(op,data={},silent=false){
  if(sending.current)return false
  const id=++seq.current
  if(!silent){sending.current=true;lock(true);warn('');tell('')}
  try{
   const r=await post('airport/'+op,{...data,rev:state.current?.g.rev})
   if(seq.current!==id)return false
   const up=state.current&&level(r.g)>level(state.current.g)
   offset.current=r.now-Date.now();time(r.now);state.current=r;set(r)
   if(r.message)tell(r.message+(up?' · 🎉 Lên cấp '+level(r.g):''))
   if(op!=='sync')sound.play(up||['land','paint'].includes(op)?'win':['seat','start','order','swap','tour','trip'].includes(op)?'match':'flip')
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
  if(!await askUser(s.g.open?.fast?'Quay về màn hình bắt đầu? Khách đã xếp chỗ được giữ lại nhưng đồng hồ vẫn chạy.':'Quay về màn hình bắt đầu? Các chuyến bay vẫn được giữ lại.'))return
  seq.current++;state.current=null;set(null);warn('');tell('');lock(false);sending.current=false
 }
 if(!s)return <StartScreen path="quan-ly-san-bay" disabled={busy} start={()=>{sound.prepare();send('sync')}}>
 <Choices title="Nhịp xếp chỗ" value={mode} onChange={choose} columns={2} options={[['calm','🍃 Thong thả'],['fast','⚡ Nhanh tay']]}/>
 <small>{mode==='fast'?'Mỗi chuyến có đồng hồ. Kịp giờ được thêm 25% tiền, trễ giờ không bị phạt.':'Không tính giờ, cứ từ từ đọc điều ước của từng khách.'}</small>
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {g}=s,lv=level(g),go=k=>{show(k);warn('');tell('')}
 const alert=(error||notice)&&<div className="ap-alert" role="status">{error||notice}</div>
 const top=<><ModeButton onClick={menu}>⚙ Đổi chế độ · {mode==='fast'?'Nhanh tay':'Thong thả'}</ModeButton>
 <div className="ap-top"><BusinessWallet amount={g.coins} game="airport"/><b>✈️ Cấp {lv}<small>{g.xp}/{nextXp(lv)} kinh nghiệm</small></b><SoundButton sound={sound}/></div></>
 if(g.open)return <main className="ap-game">{top}{error&&alert}<Cabin key={(g.open.id??'lane'+g.open.lane)+':'+g.open.at} {...{g,now,busy}} hear={k=>sound.play(k)} finish={put=>{show(g.open.lane===undefined?0:4);send('seat',{put})}} later={()=>send('later')}/></main>
 const work=(v,at)=>at==='seat'?send('board',{id:v.id,fast:mode==='fast'}):at==='done'?send('land',{id:v.id}):tell(steps[at]+', còn '+clock(v.until-now)+'.')
 return <main className="ap-game">{top}
 <SegmentedControl className="ap-tabs" size="sm" fullWidth ariaLabel="Mục sân bay" value={tab} onChange={go} options={tabs.map((t,k)=>[k,t])}/>
 {alert}
 <fieldset className="ap-body" disabled={busy}>
 {tab===0&&<div className="ap-home"><Scene {...{g,now,work}} take={()=>go(1)}/><Flights {...{g,now,work}} take={()=>go(1)}/></div>}
 {tab===1&&<Jobs {...{s,now,send}}/>}
 {tab===2&&<Shop {...{s,now,send}}/>}
 {tab===3&&<Tours {...{s,send}}/>}
 {tab===4&&<Lanes {...{g,now,send,fast:mode==='fast'}}/>}
 {tab===5&&<div className="ap-two">{Object.entries(upgrades).map(([key,[icon,name,text,costs]])=>{const c=costs[g.up[key]]
 return <div key={key} className="ap-line"><span>{icon}</span><div><b>{name} · {g.up[key]}/{costs.length}</b><small>{text}</small></div><button className="primary" disabled={!c||g.coins<c} onClick={()=>send('upgrade',{key})}>{c?c+' xu':'Tối đa'}</button></div>})}</div>}
 </fieldset></main>
}
