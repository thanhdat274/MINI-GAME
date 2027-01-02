import React,{useEffect,useRef,useState} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SegmentedControl from '../../ui/SegmentedControl'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import {goTo} from '../../navigation'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import {visitNote} from '../airport/visit.mjs'
import {decorNote} from '../furniture/decor.mjs'
import BusinessWallet from '../BusinessWallet'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import win from '../memory/audio/win.mp3'
import {businesses,buildings,gifts,stats,zone,zones,home,homes,titles,expansion,climate,festive,night,minute} from './rules.mjs'
import TownMap from './Map'
import Stock from './Stock'
import Finance from './Finance'
import Team from './Team'
import Tasks from './Tasks'
import Bazaar from './Bazaar'
import './town.css'
const path='thi-tran-hanh-phuc'
const tabs=['Xây','Dân cư','Kho','Tài chính','Bạn bè','Nhân viên','Nhiệm vụ','Chợ']
// Thứ tự hiện trên thanh chọn. Số là mã mục, giữ nguyên để liên kết cũ vẫn đúng.
const menuOrder=[0,1,6,7,5,2,3]
const opened=()=>({kho:2,'tai-chinh':3,'nhan-vien':5,'nhiem-vu':6,cho:7})[new URLSearchParams(location.search).get('tab')]||0
const invite=()=>new URLSearchParams(location.search).get('pho')?.match(/^\d{6}$/)?.[0]||''
function Code({value,type}){
 return <input className="tw-code" inputMode="numeric" maxLength={6} aria-label="Mã thị trấn" placeholder="Mã 6 số" value={value} onChange={e=>type(e.target.value.replace(/\D/g,''))}/>
}
export default function Town(){
 const [s,set]=useState(null),[visit,mode]=useState(false),[code,type]=useState(''),[entering,enter]=useState(()=>!!invite())
 const [tab,show]=useState(opened),[tool,pick]=useState(''),[from,move]=useState(null),[picked,hold]=useState(null),[msg,tell]=useState(''),[error,warn]=useState(''),[busy,lock]=useState(false),[now,time]=useState(0)
 const [tasks,note]=useState(null),book=useRef(null)
 const current=useRef(null),pending=useRef(false),seq=useRef(0),offset=useRef(0)
 const sound=useGameSounds('town:sound',{flip,match,win})
 function change(t){show(t);pick('');move(null);hold(null);tell('');warn('')}
 async function request(op='sync',data={},quiet=false){
  if(pending.current)return
  const id=++seq.current,prev=current.current
  if(!quiet){pending.current=true;lock(true);tell('');warn('')}
  try{
   const r=await post('town/'+op,{code:prev?.code,rev:prev?.g.rev,...data})
   if(id!==seq.current)return
   if(prev?.code!==r.code){
    history.replaceState(null,'','/'+path+(r.owner?'':'?pho='+r.code))
    change(!r.owner?1:prev?0:tab);type('')
   }
   offset.current=r.now-Date.now();time(r.now);current.current=r;set(r)
   if(r.message){tell(r.message);sound.play(op==='collect'?'win':'match')}
   if(op==='move'){pick('');move(null)}
   if(op==='remove')hold(null)
  }catch(e){
   if(id===seq.current)warn(errorText(e))
  }finally{if(id===seq.current){lock(false);pending.current=false;enter(false)}}
 }
 // Sổ nhiệm vụ có số phiên bản riêng. Nhận thưởng xong thì đọc lại thị trấn để ví và kho khớp nhau.
 async function quest(op='sync',data={}){
  const act=op!=='sync'
  if(act){
   if(pending.current)return
   pending.current=true;lock(true);tell('');warn('');seq.current++
  }
  try{
   const r=await post('quests/'+op,{rev:book.current?.rev,...data})
   book.current=r;note(r)
   if(act){pending.current=false;lock(false);await request('sync',{},true)}
   if(r.message){tell(r.message);sound.play(/xu/.test(r.message)?'win':'match')}
  }catch(e){if(act){warn(errorText(e));pending.current=false;lock(false);quest()}}
 }
 // Chuyển hoặc bán hàng bằng thao tác của trò giữ món đó, rồi đọc lại kho chung.
 async function ship([op,data],done){
  if(pending.current)return false
  pending.current=true;lock(true);tell('');warn('');seq.current++
  let ok=false
  try{done=(await post(op,data)).message||done;ok=true}catch(e){warn(errorText(e))}
  pending.current=false;lock(false)
  await request('sync',{},true)
  if(ok){tell(done);sound.play('match')}
  return ok
 }
 useEffect(()=>{
  const link=invite()
  if(link)request('sync',{code:link})
  let last=0,read=0
  function update(){
   if(document.hidden||!current.current)return
   const t=Date.now()+offset.current
   time(t)
   if(current.current.owner&&!pending.current&&t-read>=20000){read=t;quest()}
   if(t-last>=6000||t-current.current.g.at>=minute&&t-last>=1000){
    last=t;request('sync',{},true)
   }
  }
  const timer=setInterval(update,1000)
  document.addEventListener('visibilitychange',update)
  return ()=>{seq.current++;pending.current=false;clearInterval(timer);document.removeEventListener('visibilitychange',update)}
 },[])
 async function menu(){
  if(!await askUser('Quay lại chọn thị trấn? Tiến độ đã được lưu.'))return
  seq.current++;current.current=null;pending.current=false;lock(false);set(null);mode(false);change(0);type('')
  history.replaceState(null,'','/'+path)
 }
 if(!s&&entering)return <main className="tw-game">Đang mở thị trấn…</main>
 if(!s)return <StartScreen path={path} start={()=>{sound.prepare();request('sync',{code:visit?code:''})}} disabled={busy||visit&&code.length!==6}>
 <Choices title="Chọn thị trấn" value={visit} onChange={mode} options={[[false,'Thị trấn của tôi'],[true,'Thăm bạn']]}/>
 {visit?<Code value={code} type={type}/>:<small>Thị trấn mới có 8 cư dân, 13 cơ sở kinh doanh và 180 xu vốn xây dựng.</small>}
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {g,owner,chain}=s,m=stats(g),link=location.origin+'/'+path+'?pho='+s.code
 const left=Math.max(0,Math.ceil((g.at+minute-now)/1000))
 function select(k){warn('');tell('');pick(tool===k?'':k);move(null);hold(null);sound.play('flip')}
 async function choose(p){
  if(busy)return
  const b=g.land[p],name=home(g,p)?.[0]||buildings[b]?.[0]||businesses[b]?.[0]
  warn('');tell('');hold(null)
  if(!owner)return tell(name||'Đất trống')
  if(tool==='remove'){
   if(!buildings[b])return warn('Chọn đường hoặc công trình dân dụng.')
   if(await askUser('Dỡ '+name+'? Chi phí xây dựng không được hoàn lại.'))request('remove',{p})
  }else if(tool==='move'){
   if(from===null){
    if(!b||b==='road')return warn('Chọn một tòa nhà hoặc công viên.')
    move(p);tell('Đã chọn '+name+'. Chạm ô trống cạnh đường.')
   }else request('move',{p,from})
  }else if(tool)request('build',{kind:tool,p})
  else if(businesses[b])goTo('/'+businesses[b][1])
  else if(homes[b]){hold(p);sound.play('flip')}
  else if(b)tell(name+' · '+buildings[b][3])
  else{change(0);tell('Chọn công trình rồi chạm ô đất sát đường.')}
 }
 const suggestion=g.food<m.food||g.goods<m.goods?'Cần giao thêm hàng. Xem mục Kho.':g.pop>=m.cap?'Đã hết chỗ ở. Hãy xây hoặc nâng cấp nhà.':m.jobs<g.pop?'Cần thêm việc làm.':m.happy<55?'Hãy hạ thuế hoặc tăng dịch vụ.':'Đang thu hút thêm cư dân.'
 const busySites=Object.keys(chain?.alerts||{}).length,wide=owner&&(tab===2||tab===3||tab>=5)
 const house=picked!==null&&home(g,picked),next=house&&homes[g.land[picked]][(g.lv[picked]||0)+1]
 const place=tool&&buildings[tool]&&zones.find(v=>v[2].includes(tool))
 return <main className="tw-game">
 <ModeButton onClick={menu}>Đổi chế độ</ModeButton>
 <div className="tw-head">{owner?<BusinessWallet amount={g.coins} game="town"/>:<button onClick={()=>request('sync',{code:''})}>Về phố tôi</button>}
 <b>👥 {g.pop}/{m.cap}</b><b>😊 {m.happy}%</b><SoundButton sound={sound}/></div>
 <div className={'tw-body'+(wide?' tw-wide':'')}>
 {!wide&&<div className="tw-scene">
 <div className="tw-row tw-sky"><b>{titles[zone(g.pop)]} · {g.name}</b><span>{night(g.tick)?'🌙':'☀️'} {climate(g.tick)} · {left}s</span></div>
 <TownMap g={g} tool={tool==='move'&&from===null?'':tool} choose={choose} chain={chain} now={now} code={s.code}/>
 <div className="tw-foot">{festive(g)?'🎉 Đang có lễ hội · Thuế ×2 · Hạnh phúc +15':tool?tool==='move'?from===null?'Chọn công trình cần dời':'Chạm ô trống mới':tool==='remove'?'Chọn công trình cần dỡ':buildings[tool][0]+' · '+buildings[tool][3]+(place?' · Hợp '+place[0].toLowerCase():''):owner?busySites?'🔔 '+busySites+' cơ sở cần bạn · Chạm vào để mở':'Chạm cơ sở để mở game · Kéo để xem':'Bạn đang thăm thị trấn'}</div>
 </div>}
 <div className="tw-panel">
 <SegmentedControl className="tw-tabs" size="sm" fullWidth ariaLabel="Mục quản lý thị trấn" value={tab} onChange={change} options={(owner?menuOrder:[1,4]).map(k=>{const n=k===6?tasks?.waiting:k===7?tasks?.mail:0;return [k,n?<>{tabs[k]}<em className="tw-dot" aria-label={n+' việc chờ'}>{n}</em></>:tabs[k]]})}/>
 {(error||msg)&&<button className="tw-note" role="status" onClick={()=>{warn('');tell('')}}>{error||msg} ×</button>}
 <fieldset disabled={busy}>
 {house&&<div className="tw-card"><b>{house[0]} · {house[1]} chỗ ở</b>
 <span>{next?'Lên '+next[0].toLowerCase()+': '+next[1]+' chỗ ở, thêm 1 xu thuê mỗi phút':'Đã là cấp cao nhất.'}</span>
 <div className="tw-row">{next&&<button className="primary" disabled={g.coins<house[2]} onClick={()=>request('improve',{p:picked})}>⬆ Nâng cấp · {house[2]} xu</button>}<button onClick={()=>hold(null)}>Đóng</button></div></div>}
 {owner&&tab===0&&<>
 <div className="tw-grid">{Object.entries(buildings).filter(([k])=>!gifts[k]||g.gifts?.includes(k)&&!Object.values(g.land).includes(k)).map(([k,[name,cost,icon]])=><button key={k} aria-pressed={tool===k} title={buildings[k][3]} onClick={()=>select(k)}>{icon} {name}<small>{cost?cost+' xu':'Quà tặng'}</small></button>)}
 <button aria-pressed={tool==='move'} onClick={()=>select('move')}>↔ Dời nhà</button></div>
 <div className="tw-row tw-tools"><button aria-pressed={tool==='remove'} onClick={()=>select('remove')}>⛏ Dỡ bỏ</button><button onClick={()=>select('')}>Dừng xây</button>
 <button disabled={!expansion(g.n)} onClick={()=>request('expand')}>{expansion(g.n)?'Mở đất '+(g.n+2)+'×'+(g.n+2)+' · '+expansion(g.n)+' xu':'Đất tối đa'}</button></div>
 </>}
 {tab===1&&<>
 <div className="tw-row"><b>Việc làm · {Math.min(g.pop,m.jobs)}/{m.jobs}</b><span>Thất nghiệp · {Math.max(0,g.pop-m.jobs)}</span></div>
 <small>🌳 {m.services[0]} chỗ vui chơi · 🏫 {m.services[1]} chỗ học · 🏥 {m.services[2]} chỗ khám</small>
 <small>🗺️ Đúng khu +{m.order} · ⛲ Đẹp phố +{m.charm} hạnh phúc{g.care>g.tick&&' · 🔧 Xe buýt đúng giờ +4'}</small>
 <b>{suggestion}</b>
 {owner&&<>
 <div className="tw-tabs">{['Thấp','Vừa','Cao'].map((v,i)=><button key={v} aria-pressed={g.rate===i+1} onClick={()=>request('rate',{rate:i+1})}>Thuế {v.toLowerCase()}</button>)}</div>
 {visitNote(g,'town')&&<small>{visitNote(g,'town')}</small>}{decorNote(g,'town')&&<small>{decorNote(g,'town')}</small>}
 <small>Tiền thuế {g.tax} xu · Tiền thuê nhà {g.rent} xu</small>
 <button className="primary" disabled={!g.tax&&!g.rent} onClick={()=>request('collect')}>Thu {g.tax+g.rent} xu vào ví</button>
 <button onClick={()=>change(4)}>👥 Bạn bè và mã thị trấn</button>
 </>}
 </>}
 {owner&&tab===2&&<Stock g={g} m={m} chain={chain} ship={ship}/>}
 {owner&&tab===3&&<Finance g={g} chain={chain} request={request}/>}
 {owner&&tab===5&&<Team refresh={()=>request('sync',{},true)} play={sound.play}/>}
 {owner&&tab===6&&<Tasks s={tasks} ask={quest} now={now}/>}
 {owner&&tab===7&&<Bazaar refresh={()=>{request('sync',{},true);quest()}} play={sound.play} now={now} share={()=>change(4)} visit={code=>request('sync',{code})}/>}
 {tab===4&&<>
 <b>Mã thị trấn · {s.code}</b>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(link);tell('Đã sao chép liên kết mời.')}catch{tell(link)}}}>Sao chép liên kết mời</button>
 <div className="tw-row"><Code value={code} type={type}/><button disabled={code.length!==6} onClick={()=>request('sync',{code})}>Ghé thăm</button></div>
 <small>Khách có thể xem bản đồ và dân cư. Chỉ chủ thị trấn được xây dựng và thu tiền.</small>
 </>}
 </fieldset>
 </div></div>
 </main>
}
