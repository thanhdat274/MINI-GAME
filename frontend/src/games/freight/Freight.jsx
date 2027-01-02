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
import {visits} from '../airport/visit.mjs'
import {rates} from '../furniture/decor.mjs'
import BusinessWallet from '../BusinessWallet'
import {wares as products} from '../tailor/clothes.mjs'
import {start,stops,labels,routes,accepts,layout,contracts,regions,quote,capacity,cost,adjacent} from './rules.mjs'
import Map from './Map'
import './freight.css'

const pages=['Điều xe','Gara','Nhật ký']
const destinations={town:'/thi-tran-hanh-phuc',factory:'/quan-ly-nha-may-che-bien',bistro:'/nha-hang-hanh-phuc?tu=trai',market:'/quan-ly-sieu-thi?tu=trai',harbor:'/quan-ly-cang-bien?tab=kho',tailor:'/xuong-may-hanh-phuc?tab=kho'}
const sources={farm:'Nông trại',factory:'Nhà máy',harbor:'Kho cảng',tailor:'Xưởng may',recycle:'Nhà máy tái chế'}
export default function Freight(){
 const sound=useGameSounds('freight:sound',{flip,match})
 const [s,set]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(''),[notice,tell]=useState('')
 const params=new URLSearchParams(location.search),source=params.get('don')
 const [mode,choose]=useState(['factory','harbor','tailor','recycle'].includes(source)?source:source?'farm':'port')
 const [target,to]=useState(['town','harbor','bistro','factory','tailor'].includes(params.get('to'))?params.get('to'):source==='raw'?'factory':source==='market'||params.get('to')==='market'||source==='tailor'||source==='recycle'?'market':'bistro'),[item,pick]=useState(Number(params.get('item')??-1)),[qty,amount]=useState(1),[route,plan]=useState([start])
 const [tab,show]=useState(0),[now,time]=useState(0)
 const offset=useRef(0),seq=useRef(0),pending=useRef(false),state=useRef(null)
 const g=s?.g,j=g?.job,from=j?j.source:mode
 const bag=(from==='factory'?s?.finished:from==='harbor'?s?.quay:from==='tailor'?s?.closet:from==='recycle'?s?.heap:s?.bag)||[]
 const dest=j?.target||(mode==='port'?'port':target)
 const options=products.flatMap((p,i)=>bag[i]&&accepts(dest,i)?[i]:[])
 const i=options.includes(item)?item:options[0]
 const max=g?Math.min(bag[i]||0,capacity(g)):0
 const count=dest==='port'?1:Math.min(max,qty)
 const path=j?.path||route
 async function send(op,data={},silent=false){
  if(pending.current)return
  const id=++seq.current
  if(!silent){pending.current=true;lock(true);warn('');tell('')}
  const before=state.current?.g
  try{
   const r=await post('freight/'+op,{...data,rev:before?.rev})
   if(seq.current!==id)return
   offset.current=r.now-Date.now();time(r.now);state.current=r;set(r)
   if(r.g.done!==before?.done||before?.job&&!r.g.job)plan([start])
   if(op==='finish'){tell('Giao thành công · +'+before.job.reward+' xu vào ví chung');sound.play('match')}
   if(op==='cancel')tell(before.job.target==='port'?'Đã hủy chuyến.':'Đã trả hàng về kho gửi.')
   if(op==='dispatch'||op==='improve')sound.play('flip')
  }catch(e){
   if(seq.current===id)warn(errorText(e))
  }finally{if(seq.current===id){pending.current=false;lock(false)}}
 }
 useEffect(()=>{
  if(!s)return
  const sync=()=>{if(!document.hidden)send('sync',{},true)}
  const timer=setInterval(sync,6000)
  document.addEventListener('visibilitychange',sync)
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',sync)}
 },[!!s])
 useEffect(()=>{
  if(!j)return
  const timer=setInterval(()=>time(Date.now()+offset.current),matchMedia('(prefers-reduced-motion: reduce)').matches?1000:80)
  return ()=>clearInterval(timer)
 },[j?.at])
 function move(n){
  if(!g||j||busy)return
  if(n===layout(g.done).blocked)return warn('Đường bị chặn. Hãy đi vòng.')
  if(route.includes(n))plan(route.slice(0,route.indexOf(n)+1))
  else if(adjacent(route.at(-1),n))plan([...route,n])
  else return warn('Chọn nút liền kề với cuối tuyến màu vàng.')
  warn('');tell('')
 }
 useEffect(()=>{
  if(!s||j||tab)return
  function key(e){
   if(e.target.closest('input,select,dialog')||document.querySelector('dialog[open]'))return
   const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[e.key]
   if(step){e.preventDefault();move(route.at(-1)+step)}
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 })
 async function menu(){
  if(j&&!await askUser('Về màn hình chọn đơn? Xe vẫn tiếp tục chuyến hiện tại.'))return
  seq.current++;state.current=null;set(null);show(0);plan([start]);warn('');tell('');lock(false);pending.current=false
 }
 if(!s)return <StartScreen path="van-chuyen-hang-hoa" disabled={busy} start={()=>{sound.prepare();send('sync')}}>
 <Choices title="Nguồn hàng" value={mode} onChange={m=>{choose(m);if(m!=='port'&&!routes[m].includes(target))to(routes[m][0])}} columns={2} options={[['port','Chở thuê'],...Object.entries(sources)]}/>
 {mode!=='port'&&<Choices title="Giao đến" columns={2} value={target} onChange={to} options={routes[mode].map(k=>[k,labels[k]])}/>}
 <small>Chuyến đang chạy sẽ tự mở lại. Cước giao hàng vào ví chung.</small>
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const info=j||quote(g,path,count,now)
 const ready=path.at(-1)===stops[dest]&&count>0
 const remaining=j?Math.max(0,Math.ceil((j.until-now)/1000)):0
 return <main className="ft-game">
 <ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>
 <div className="ft-top"><BusinessWallet amount={g.coins} game="freight"/><b>🚚 {g.done} chuyến</b><SoundButton sound={sound}/></div>
 <div className="ft-body"><div>
 <Map g={g} path={path} target={dest} now={now} choose={n=>{show(0);move(n)}}/>
 <div className="ft-key"><b>{regions[layout(g.done).region]}</b><b>★ +{layout(g.done).region===1?12:8} xu</b><b>🟠 Chậm ×2</b><b>🔴 Cấm đi</b>{layout(g.done).express&&<b>⚡ Hỏa tốc ×1.5</b>}{g.uniform>0&&<b>🎒 Đồng phục +25% · {g.uniform} chuyến</b>}{g.tour>0&&<b>✈️ Khách du lịch +{visits.freight[1]} xu · {g.tour} chuyến</b>}{g.decor>0&&<b>🪑 +{rates[g.decor]} xu / 3 chuyến</b>}{g.green>0&&<b>🔩 Xe nhanh +30% · {g.green} chuyến</b>}{g.power>0&&<b>⚡ Xe điện +20% · {g.power} chuyến</b>}{g.care>now&&<b>🔧 Lốp mới · nhanh thêm 12%</b>}{g.wing>0&&<b>🏗️ Bãi xe tầng {g.wing} · nhanh thêm {g.wing*4}%</b>}</div>
 </div>
 <div className="ft-panel">
 <SegmentedControl className="ft-tabs" size="sm" fullWidth ariaLabel="Mục điều phối" value={tab} onChange={k=>{show(k);warn('')}} options={pages.map((label,k)=>[k,label])}/>
 {(error||notice)&&<div className="ft-alert" role="status">{error||notice}</div>}
 <fieldset disabled={busy}>
 {!tab&&<>
 <h2>{dest==='port'?'Chở thuê':sources[from]} → {labels[dest]}</h2>
 {j?<><b>{j.cargo} × {j.count} · +{j.reward} xu</b>
 <progress value={Math.max(0,now-j.at)} max={j.duration}/>
 <button className="primary" disabled={remaining>0} onClick={()=>send('finish')}>{remaining?'Đang chạy · '+remaining+'s':'Giao hàng · +'+j.reward+' xu'}</button>
 <button onClick={async()=>{if(await askUser('Hủy chuyến và bỏ tiền cước?'))send('cancel')}}>{dest==='port'?'Hủy chuyến':'Trả hàng về kho'}</button>
 </>:<>
 {dest==='port'?<b>{contracts[g.done%contracts.length]}</b>:max?<div className="ft-select">
 <GameSelect ariaLabel={from==='factory'?'Thành phẩm nhà máy':from==='harbor'?'Hàng trong kho cảng':from==='tailor'?'Đồ trong tủ xưởng may':from==='recycle'?'Hàng xanh trong kho':'Hàng từ trại'} value={i} options={options.map(k=>[k,products[k][0]+' '+products[k][1]+' · còn '+bag[k]])} onChange={v=>{pick(v);amount(1)}}/>
 <GameSelect ariaLabel="Số lượng" value={count} options={Array.from({length:max},(_,a)=>[a+1,'× '+(a+1)])} onChange={amount}/></div>:<p>Kho chưa có hàng phù hợp. {from==='factory'?<a href="/quan-ly-nha-may-che-bien">Về nhà máy ↗</a>:from==='harbor'?<a href="/quan-ly-cang-bien">Về cảng ↗</a>:from==='tailor'?<a href="/xuong-may-hanh-phuc">Về xưởng may ↗</a>:from==='recycle'?<a href="/nha-may-tai-che">Về nhà máy tái chế ↗</a>:<a href="/nong-trai-vui-ve">Ghé trại thu hoạch ↗</a>}</p>}
 <p>{ready?'Đã nối tới điểm giao.': 'Chạm các nút kề nhau từ xe đến cờ xanh. Chạm lại để lùi.'}</p>
 <div className="ft-quote"><b>{path.length-1} chặng · {Math.ceil(info.duration/1000)}s</b><button disabled={path.length===1} onClick={()=>{plan([start]);warn('')}}>Vẽ lại</button></div>
 <button className="primary" disabled={!ready} onClick={()=>send('dispatch',{source:dest==='port'?'farm':from,target:dest,i,count,path})}>{ready?'Xuất phát · +'+info.reward+' xu':'Xuất phát'}</button>
 {g.history[0]&&destinations[g.history[0].target]&&<a href={destinations[g.history[0].target]}>Mở kho {labels[g.history[0].target].toLowerCase()} ↗</a>}
 </>}
 </>}
 {tab===1&&<>
 <h2>Gara xe tải</h2>
 {['engine','box'].map(key=><button key={key} disabled={!!j||g[key]>=3||cost(g[key])>g.coins} onClick={()=>send('improve',{key})}>
 {key==='engine'?'⚙ Động cơ · '+(2-.3*g.engine).toFixed(1)+'s/chặng':'📦 Thùng xe · '+capacity(g)+' món'}
 <small>{g[key]===3?'Tối đa':'Nâng cấp · '+cost(g[key])+' xu'}</small></button>)}
 <small>{j?'Hoàn tất chuyến để nâng cấp.':'Mỗi cấp động cơ tiết kiệm 0,3 giây mỗi chặng.'}</small>
 </>}
 {tab===2&&<><h2>Đã kiếm {g.earned} xu</h2>
 {!g.history.length&&<p>Chưa có chuyến hoàn thành.</p>}
 {g.history.map((h,k)=><div key={k} className="ft-quote"><span>{h.cargo} × {h.count}<small>{labels[h.target]}</small></span><b>+{h.reward} xu</b></div>)}</>}
 </fieldset></div></div></main>
}
