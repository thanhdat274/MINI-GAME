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
import Scene,{Garden,clock} from './Scene'
import Sorting from './Sorting'
import {greens,firstGreen,bins,sources,recipes,gives,upgrades,garden,clients,level,nextXp,room,held,busy as making,machines,orderCount,pending,seconds,most,trend,shopPrice,slot,slotTime} from './rules.mjs'
import './recycle.css'

const tabs=['Gom rác','Tái chế','Đơn hàng','Chuỗi','Vườn','Nâng cấp']
const targets={market:'🛒 Siêu thị',port:'⚓ Cảng',town:'🏡 Thị trấn'}
const names=greens.map(v=>v[0]+' '+v[1])
const valid=(v,max)=>Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=max
const Amount=({name,max,value,set})=><input type="number" min="1" max={max} aria-label={name} value={value} onChange={e=>set(e.target.value)}/>
const Raw=({g})=><div className="rc-goods">{bins.slice(0,6).map((b,k)=><span key={k}>{b[0]}<b>{g.raw[k]}</b><small>{b[1]}</small></span>)}</div>

function Works({g,now,send}){
 const [n,set]=useState('3'),lv=level(g),count=Number(n),space=room(g)-held(g)-making(g)
 return <div className="rc-two"><section className="rc-wide"><div className="rc-row"><h2>♻️ Máy tái chế</h2><b>{g.lines.length}/{machines(g)} máy chạy</b></div>
 <Raw g={g}/>
 {g.lines.map(v=>{const done=v.until<=now;return <div key={v.id} className="rc-line"><span>{greens[v.k][0]}</span><div><b>{v.count} {greens[v.k][1].toLowerCase()}</b><progress value={Math.min(now-v.at,v.until-v.at)} max={v.until-v.at}/></div><button className="primary" disabled={!done} onClick={()=>send('gather',{id:v.id})}>{done?'Cất kho':clock(v.until-now)}</button></div>})}
 <SegmentedControl size="sm" fullWidth ariaLabel="Số món mỗi mẻ" value={n} onChange={set} options={['1','3','5','10'].map(v=>[v,v+' món'])}/></section>
 {recipes.map(([parts,,need],k)=>{const ok=most(g,k)>=count,locked=need>lv
 return <div key={k} className="rc-line"><span>{greens[k][0]}</span><div><b>{greens[k][1]}</b><small>{parts.map(([b,c])=>bins[b][0]+' '+c*count+' '+bins[b][1].toLowerCase()).join(' + ')} · {clock(Math.ceil(seconds(g,k)*count*(g.power>0?.8:1)*(g.care>now?.88:1))*1000)}{g.power>0&&' ⚡'}{g.care>now&&' 🔧'}</small></div>
 <button disabled={locked||!ok||space<count||g.lines.length>=machines(g)} onClick={()=>send('run',{k,count})}>{locked?'Cấp '+need:!ok?'Thiếu rác':space<count?'Kho đầy':'Chạy máy'}</button></div>})}</div>
}
function Orders({s,now,send}){
 const {g}=s,mine=greens.flatMap((_,k)=>g.bag[firstGreen+k]>0?[k]:[])
 const [item,pick]=useState(-1),[qty,many]=useState('1')
 const k=mine.includes(item)?item:mine[0],max=Math.min(100,g.bag[firstGreen+k]||0),ok=valid(qty,max),hot=trend(now)
 return <div className="rc-two"><section><h2>📋 Đơn đặt hàng</h2>
 {g.orders.slice(0,orderCount(s.pop)).map(o=>{const ready=o.items.every(([k,n])=>g.bag[firstGreen+k]>=n)
 return <div key={o.seed} className="rc-line rc-order"><div><b>{clients[o.who]} · {o.pay} xu</b><small>{o.items.map(([k,n])=>greens[k][0]+' '+greens[k][1].toLowerCase()+' '+Math.min(n,g.bag[firstGreen+k])+'/'+n).join(', ')}</small></div>
 <div className="rc-pair"><button className="primary" disabled={!ready} onClick={()=>send('order',{order:o.seed})}>Giao</button><button disabled={now<g.skip} aria-label={'Đổi đơn của '+clients[o.who]} onClick={()=>send('skip',{order:o.seed})}>🔄</button></div></div>})}
 <small>{s.pop<30?<a href="/thi-tran-hanh-phuc">Thị trấn đông dân hơn sẽ có thêm đơn ↗</a>:'Khách quen đang rất đông.'}</small></section>
 <section><div className="rc-row"><h2>🏪 Bán tại cửa hàng</h2><b>{held(g)}/{room(g)} món</b></div>
 <p>🔥 {greens[hot][1]} đang được giá, bán thêm 40%. Đổi sau {clock((slot(now)+1)*slotTime-now)}.</p>
 {k===undefined?<p>Kho chưa có hàng. Vào Tái chế để máy làm món đầu tiên.</p>:<div className="rc-form"><GameSelect ariaLabel="Món cần bán" value={k} options={mine.map(v=>[v,names[v]+' · '+g.bag[firstGreen+v]])} onChange={v=>{pick(v);many('1')}}/><Amount name="Số món bán" max={max} value={qty} set={many}/>
 <button className="primary" disabled={!ok} onClick={()=>send('sell',{k,count:Number(qty)})}>Bán{ok?' · +'+shopPrice(k,now)*Number(qty)+' xu':''}</button></div>}</section></div>
}
function Chain({s,send}){
 const {g,gifts,open}=s,mine=greens.flatMap((_,k)=>g.bag[firstGreen+k]>0?[k]:[])
 const [item,pick]=useState(-1),[qty,many]=useState('1'),[target,to]=useState('market')
 const k=mine.includes(item)?item:mine[0],max=Math.min(100,g.bag[firstGreen+k]||0),n=Number(qty),ok=valid(qty,max),lots=Math.min(50,Math.floor(g.raw[5]/4))
 return <div className="rc-two"><section><div className="rc-row"><h2>📦 Kho hàng xanh</h2><b>{held(g)}/{room(g)} món</b></div>
 {k===undefined?<p>Kho đang trống. Vào Tái chế để máy làm món đầu tiên.</p>:<>
 <div className="rc-goods">{mine.map(v=><span key={v}>{greens[v][0]}<b>{g.bag[firstGreen+v]}</b><small>{greens[v][1]}</small></span>)}</div>
 <div className="rc-form"><GameSelect ariaLabel="Món trong kho" value={k} options={mine.map(v=>[v,names[v]+' · '+g.bag[firstGreen+v]])} onChange={v=>{pick(v);many('1')}}/><Amount name="Số món gửi" max={max} value={qty} set={many}/></div>
 <SegmentedControl size="sm" fullWidth ariaLabel="Nơi nhận" value={target} onChange={to} options={Object.entries(targets)}/>
 <button className="primary" disabled={!ok} onClick={()=>send('send',{target,i:firstGreen+k,count:n})}>Gửi miễn phí tới {targets[target].slice(targets[target].indexOf(' ')+1).toLowerCase()}</button>
 <a href={'/van-chuyen-hang-hoa?don=recycle&to='+(target==='port'?'harbor':target)+'&item='+(firstGreen+k)}>🚚 Chở bằng xe tải để nhận thêm cước ↗</a></>}
 <h2>🧦 Vải vụn cho xưởng may</h2><p>Cứ 4 vải vụn được 3 phần vải thường. Đang có {g.raw[5]} vải vụn.</p>
 <button disabled={!lots||!open.includes('tailor')} onClick={()=>send('scrap',{count:lots})}>{!open.includes('tailor')?'Mở Xưởng may trước':lots?'Gửi '+lots*4+' vải vụn · được '+lots*3+' vải':'Cần ít nhất 4 vải vụn'}</button>
 </section><section><h2>🎁 Quà xanh cho chuỗi</h2>
 {Object.entries(gives).map(([key,[icon,name,k,count,uses,text]])=>{const have=g.bag[firstGreen+k],left=gifts[key]
 return <div key={key} className="rc-line"><span>{icon}</span><div><b>{name} · {text}</b><small>{have}/{count} {greens[k][0]} {greens[k][1].toLowerCase()} · {key==='town'?uses+' phút':uses+' lượt'}{left?' · còn '+left:''}</small></div>
 <button disabled={have<count||!open.includes(key)||left>uses*2} onClick={()=>send('give',{target:key})}>{open.includes(key)?'Tặng':'Chưa mở'}</button></div>})}</section></div>
}
export default function Recycle(){
 const sound=useGameSounds('recycle:sound',{flip,match,win})
 const [s,set]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(''),[notice,tell]=useState('')
 const [mode,choose]=useState('calm'),[tab,show]=useState({taiche:1,don:2,chuoi:3}[new URLSearchParams(location.search).get('tab')]||0),[now,time]=useState(0)
 const offset=useRef(0),seq=useRef(0),sending=useRef(false),state=useRef(null)
 async function send(op,data={},silent=false){
  if(sending.current)return false
  const id=++seq.current
  if(!silent){sending.current=true;lock(true);warn('');tell('')}
  try{
   const r=await post('recycle/'+op,{...data,rev:state.current?.g.rev})
   if(seq.current!==id)return false
   const up=state.current&&level(r.g)>level(state.current.g),lv=level(r.g)
   offset.current=r.now-Date.now();time(r.now);state.current=r;set(r)
   if(r.message)tell(r.message+(up?' · 🎉 Lên cấp '+lv+([...bins.map(b=>b[4]),...recipes.map(v=>v[2])].includes(lv)?', mở thùng và món mới!':''):''))
   if(op!=='sync')sound.play(up||op==='plant'?'win':['sort','sell','order','give'].includes(op)?'match':'flip')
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
  if(!await askUser(s.g.job?.fast?'Quay về màn hình bắt đầu? Chuyến rác được giữ lại nhưng đồng hồ vẫn chạy.':'Quay về màn hình bắt đầu? Chuyến rác và máy đang chạy vẫn được giữ lại.'))return
  seq.current++;state.current=null;set(null);warn('');tell('');lock(false);sending.current=false
 }
 if(!s)return <StartScreen path="nha-may-tai-che" disabled={busy} start={()=>{sound.prepare();send('sync')}}>
 <Choices title="Nhịp phân loại" value={mode} onChange={choose} columns={2} options={[['calm','🍃 Thong thả'],['fast','⚡ Nhanh tay']]}/>
 <small>{mode==='fast'?'Mỗi chuyến có đồng hồ. Kịp giờ được thêm 25% tiền gom, trễ giờ không bị phạt.':'Không tính giờ, cứ từ từ nhìn kỹ từng món.'}</small>
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {g,counts,open}=s,lv=level(g),clear=()=>{warn('');tell('')}
 const alert=(error||notice)&&<div className="rc-alert" role="status">{error||notice}</div>
 const top=<><ModeButton onClick={menu}>⚙ Đổi chế độ · {mode==='fast'?'Nhanh tay':'Thong thả'}</ModeButton>
 <div className="rc-top"><BusinessWallet amount={g.coins} game="recycle"/><b>♻️ Cấp {lv}<small>{g.xp}/{nextXp(lv)} kinh nghiệm</small></b><SoundButton sound={sound}/></div></>
 if(g.job)return <main className="rc-game">{top}{error&&alert}<Sorting key={g.job.seed+':'+g.job.at} {...{g,now,busy}} hear={k=>sound.play(k)} finish={moves=>send('sort',{moves})}
  drop={async()=>{if(await askUser('Trả chuyến rác này về chỗ cũ? Các món đã phân loại sẽ không được tính.'))send('drop')}}/></main>
 const wait=Object.keys(sources).map(k=>[k,pending(g,counts,k)]),total=wait.reduce((a,[k,n])=>a+(k==='home'?0:n),0),go=k=>{show(k);clear()}
 const collect=source=>send('pick',{source,fast:mode==='fast'})
 const best=wait.reduce((a,b)=>b[1]>a[1]?b:a)[0]
 return <main className="rc-game">{top}
 <SegmentedControl className="rc-tabs" size="sm" fullWidth ariaLabel="Mục nhà máy tái chế" value={tab} onChange={go} options={tabs.map((t,k)=>[k,t])}/>
 {alert}
 <fieldset className="rc-body" disabled={busy}>
 {tab===0&&<div className="rc-home"><Scene {...{g,now,total}} pick={()=>collect(total?best:'home')} gather={v=>send('gather',{id:v.id})} work={()=>go(1)} stall={()=>go(2)}/>
 <div className="rc-panel"><div className="rc-row"><h2>🚛 Gom rác</h2><b>🍃 {g.leaf} điểm xanh</b></div>
 <div className="rc-places">{wait.sort((a,b)=>Number(b[0]==='home')-Number(a[0]==='home')||b[1]-a[1]).map(([k,n])=>{const [icon,name,path,,pay]=sources[k],shut=k!=='home'&&!open.includes(k)
 return shut?<a key={k} href={'/'+path}><span>{icon}</span><b>{name}</b><small>Mở trò này ↗</small></a>
 :<button key={k} disabled={!n} onClick={()=>collect(k)}><span>{icon}</span><b>{name}</b><small>{k==='home'?'Luôn có rác · '+pay+' xu':n?n+' chuyến · '+pay+' xu':'Chưa có rác'}</small></button>})}</div>
 {visitNote(g,'recycle')&&<small>{visitNote(g,'recycle')}</small>}{decorNote(g,'recycle')&&<small>{decorNote(g,'recycle')}</small>}
 <small>Các trò làm việc càng nhiều thì càng có rác để gom. Đã phân loại {g.loads} chuyến, kiếm {g.earned} xu.</small></div></div>}
 {tab===1&&<Works {...{g,now,send}}/>}
 {tab===2&&<Orders {...{s,now,send}}/>}
 {tab===3&&<Chain {...{s,send}}/>}
 {tab===4&&<div className="rc-two"><section><Garden g={g}/><div className="rc-row"><b>🍃 {g.leaf} điểm xanh</b><b>Tiền gom +{g.garden.length*2}%</b></div><p>Mỗi món phân loại đúng được 1 điểm xanh. Mỗi món trong vườn giúp tiền gom tăng 2%.</p></section>
 <section>{garden.map(([icon,name,cost],k)=>{const own=g.garden.includes(k);return <div key={k} className="rc-line"><span>{icon}</span><div><b>{name}</b><small>{cost} điểm xanh</small></div><button className="primary" disabled={own||g.leaf<cost} onClick={()=>send('plant',{k})}>{own?'Đã có':'Đặt'}</button></div>})}</section></div>}
 {tab===5&&<div className="rc-two">{Object.entries(upgrades).map(([key,[icon,name,text,costs]])=>{const cost=costs[g.up[key]]
 return <div key={key} className="rc-line"><span>{icon}</span><div><b>{name} · {g.up[key]}/{costs.length}</b><small>{text}</small></div><button className="primary" disabled={!cost||g.coins<cost} onClick={()=>send('upgrade',{key})}>{cost?cost+' xu':'Tối đa'}</button></div>})}</div>}
 </fieldset></main>
}
