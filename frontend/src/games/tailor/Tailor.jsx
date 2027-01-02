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
import Scene,{Stage,clock} from './Scene'
import Sewing from './Sewing'
import {Cloth} from './Cover'
import {clothes,firstWare,wares,materials,colors,trims,goods,people,upgrades,uniforms,level,nextXp,room,held,machines,guestCount,slot,slotTime,trend,shopPrice,theme,score,seconds,quote} from './rules.mjs'
import './tailor.css'

const tabs=['Tiệm may','Kho vải','Máy may','Chuỗi','Sàn diễn','Nâng cấp']
const sources={farm:['🌾 Nông trại','/nong-trai-vui-ve'],factory:['🏭 Nhà máy','/quan-ly-nha-may-che-bien'],port:['⚓ Cảng','/quan-ly-cang-bien?tab=kho']}
const targets={market:'🛒 Siêu thị',port:'⚓ Cảng',town:'🏡 Thị trấn'}
const names=clothes.map(v=>v[0]+' '+v[1])
const Amount=({name,max,value,set})=><input type="number" min="1" max={max} aria-label={name} value={value} onChange={e=>set(e.target.value)}/>
const valid=(v,max)=>Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=max
// Ba cách mang nguyên liệu: mua ngay, nhập từ chuỗi, hoặc chở bằng xe tải.
function Stock({s,send}){
 const {g,bags}=s
 const [kind,buyKind]=useState('cloth'),[color,dye]=useState(1),[qty,many]=useState('5')
 const [source,from]=useState('farm'),[item,pick]=useState(-1),[count,amount]=useState('1')
 const list=Object.keys(materials).map(Number).filter(i=>bags[source][i]>0),i=list.includes(item)?item:list[0],max=Math.min(100,bags[source][i]||0)
 const price=goods[kind][2]*Number(qty)
 return <div className="sw-two">
 <section className="sw-wide"><h2>🧺 Nguyên liệu</h2><div className="sw-goods">
 {['cloth','wool','starch'].map(k=><span key={k}>{goods[k][0]}<b>{g[k]}</b><small>{goods[k][1]}</small></span>)}
 {colors.slice(1).map(([n,a,b],k)=><span key={n}><i style={{background:a,borderColor:b}}/><b>{g.dye[k+1]}</b><small>{n}</small></span>)}</div></section>
 <section><h2>🛍️ Mua ở chợ vải</h2>
 <SegmentedControl size="sm" fullWidth ariaLabel="Loại nguyên liệu" value={kind} onChange={buyKind} options={Object.entries(goods).map(([k,v])=>[k,v[1]])}/>
 {kind==='dye'&&<Swatches value={color} set={dye} from={1}/>}
 <div className="sw-form"><span>{goods[kind][2]} xu mỗi phần</span><Amount name="Số phần mua" max={100} value={qty} set={many}/>
 <button className="primary" disabled={!valid(qty,100)||g.coins<price} onClick={()=>send('buy',{key:kind,color,count:Number(qty)})}>{valid(qty,100)?'Mua · '+price+' xu':'Nhập từ 1 đến 100'}</button></div></section>
 <section><h2>📥 Nhập từ chuỗi</h2>
 <SegmentedControl size="sm" fullWidth ariaLabel="Nơi gửi" value={source} onChange={v=>{from(v);amount('1')}} options={Object.entries(sources).map(([k,v])=>[k,v[0]])}/>
 {i!==undefined?<div className="sw-form"><GameSelect ariaLabel="Nguyên liệu nhập" value={i} options={list.map(k=>[k,wares[k][0]+' '+wares[k][1]+' · còn '+bags[source][k]])} onChange={v=>{pick(v);amount('1')}}/>
 <Amount name="Số lượng nhập" max={max} value={count} set={amount}/>
 <button className="primary" disabled={!valid(count,max)} onClick={()=>send('import',{source,i,count:Number(count)})}>Nhập · được {materials[i][2]*(Number(count)||0)} phần {materials[i][0]==='dye'?'màu '+colors[materials[i][1]][0].toLowerCase():goods[materials[i][0]][1].toLowerCase()}</button></div>
 :<p>Kho này chưa có len, nông sản nhuộm màu hoặc bột mì. <a href={sources[source][1]}>Mở kho ↗</a></p>}
 <a href={'/van-chuyen-hang-hoa?don='+(source==='port'?'harbor':source)+'&to=tailor'+(i===undefined?'':'&item='+i)}>🚚 Chở bằng xe tải để nhận thêm cước ↗</a></section></div>
}
function Swatches({value,set,from=0,only,stock}){
 return <div className="sw-colors" role="radiogroup" aria-label="Màu vải">{colors.map(([n,a,b],k)=>k<from||only!==undefined&&only!==k?null:<button key={n} type="button" role="radio" aria-checked={value===k} aria-label={'Màu '+n} disabled={!!stock&&k>0&&!stock[k]} onClick={()=>set(k)}><i style={{background:a,borderColor:b}}/><small>{n}{stock&&k>0?' · '+stock[k]:''}</small></button>)}</div>
}
function Prep({g,order,fast,start,back}){
 const list=clothes.flatMap((v,i)=>v[5]<=level(g)?[i]:[])
 const [i,pick]=useState(order?order.i:list.at(-1)),[color,dye]=useState(order&&(order.own||!order.color||g.dye[order.color])?order.color:0),[trim,put]=useState(order?order.trim:0),[starch,glue]=useState(false)
 const [,,,cloth,wool]=clothes[i],short=!order?.own&&(g.cloth<cloth||g.wool<wool),full=!order&&held(g)+2>room(g)
 return <div className="sw-prep"><div className="sw-row"><button onClick={back} aria-label="Quay lại tiệm">←</button><div><b>{order?people[order.who]+' đặt '+clothes[i][1].toLowerCase():'May để bán'}</b>
 <small>{order?'Muốn màu '+colors[order.color][0].toLowerCase()+', gắn '+trims[order.trim][0]+' '+trims[order.trim][1].toLowerCase():'Mỗi lần được 1 món, đạt 3 sao hoặc kịp giờ được 2 món'}</small></div></div>
 <div className="sw-look"><Cloth {...{i,color,trim}}/><div>
 {!order&&<GameSelect ariaLabel="Mẫu đồ" value={i} options={list.map(k=>[k,names[k]])} onChange={pick}/>}
 <Swatches value={color} set={dye} only={order?.own?order.color:undefined} stock={order?.own?null:g.dye}/>
 <div className="sw-trims" role="radiogroup" aria-label="Phụ kiện">{trims.map(([icon,n],k)=><button key={n} role="radio" aria-checked={trim===k} aria-label={n} onClick={()=>put(k)}>{icon}</button>)}</div>
 {order&&<label className="sw-check"><input type="checkbox" checked={starch} disabled={!g.starch} onChange={e=>glue(e.target.checked)}/><span>🥣 Hồ vải cho phẳng, khách trả thêm 15% · còn {g.starch}</span></label>}
 <p>{order?.own?'🛍️ Khách mang sẵn vải, không tốn nguyên liệu.':'Cần '+[cloth&&cloth+' vải thường',wool&&wool+' vải len',color&&'1 màu '+colors[color][0].toLowerCase()].filter(Boolean).join(', ')+'.'}{order&&color!==order.color?' Khác màu khách thích, giảm 25%.':''}{order&&trim!==order.trim?' Khác phụ kiện, giảm 15%.':''}</p>
 </div></div>
 <button className="primary" disabled={short||full} onClick={()=>start({order:order?.seed??null,i,color,trim,starch,fast})}>{short?'Thiếu vải, mua ở Kho vải':full?'Tủ đồ đã đầy':'✂️ Cắt vải và may'+(order?' · tới '+quote(g,order,{color,trim,starch,fast},3)+' xu':'')}</button></div>
}
function Shop({g,now,send}){
 const open=clothes.flatMap((v,i)=>v[5]<=level(g)?[i]:[])
 const [n,set]=useState('3')
 return <div className="sw-two"><section className="sw-wide"><div className="sw-row"><h2>🧵 Máy may hàng loạt</h2><b>{g.lines.length}/{machines(g)} máy chạy</b></div>
 {g.lines.map(v=>{const done=v.until<=now;return <div key={v.id} className="sw-item"><span>{clothes[v.i][0]}</span><div><b>{v.count} {clothes[v.i][1].toLowerCase()}</b><progress value={Math.min(now-v.at,v.until-v.at)} max={v.until-v.at}/></div><button className="primary" disabled={!done} onClick={()=>send('gather',{id:v.id})}>{done?'Lấy đồ':clock(v.until-now)}</button></div>})}
 {!g.lines.length&&<p>Máy chỉ may được mẫu bạn đã tự may đạt 3 sao. Máy vẫn chạy khi bạn rời trang.</p>}
 <SegmentedControl size="sm" fullWidth ariaLabel="Số món mỗi mẻ" value={n} onChange={set} options={['1','3','5'].map(v=>[v,v+' món'])}/></section>
 {open.map(i=>{const [icon,name,,cloth,wool]=clothes[i],c=Number(n),learned=g.best[i]===3,ok=g.cloth>=cloth*c&&g.wool>=wool*c
 return <div key={i} className="sw-item"><span>{icon}</span><div><b>{name}</b><small>{[cloth&&cloth*c+' vải thường',wool&&wool*c+' vải len'].filter(Boolean).join(', ')} · {clock(Math.ceil(seconds(g,i)*c*(g.power>0?.8:1)*(g.care>now?.88:1))*1000)+(g.power>0?' ⚡':'')+(g.care>now?' 🔧':'')}</small></div>
 <button disabled={!learned||!ok||g.lines.length>=machines(g)} onClick={()=>send('run',{i,count:c})}>{!learned?'Cần 3 ⭐':ok?'Chạy máy':'Thiếu vải'}</button></div>})}</div>
}
function Chain({s,send,now}){
 const {g,wearing}=s,mine=clothes.flatMap((_,i)=>g.bag[firstWare+i]>0?[i]:[])
 const [item,pick]=useState(-1),[qty,many]=useState('1'),[target,to]=useState('market')
 const i=mine.includes(item)?item:mine[0],max=Math.min(100,g.bag[firstWare+i]||0),n=Number(qty),ok=valid(qty,max)
 return <div className="sw-two"><section><div className="sw-row"><h2>🚪 Tủ đồ</h2><b>{held(g)}/{room(g)} món</b></div>
 {i===undefined?<p>Tủ đang trống. Vào Tiệm may, chọn May để bán, hoặc cho máy chạy.</p>:<>
 <div className="sw-goods">{mine.map(k=><span key={k}>{clothes[k][0]}<b>{g.bag[firstWare+k]}</b><small>{clothes[k][1]}</small></span>)}</div>
 <div className="sw-form"><GameSelect ariaLabel="Món trong tủ" value={i} options={mine.map(k=>[k,names[k]+' · '+g.bag[firstWare+k]])} onChange={v=>{pick(v);many('1')}}/><Amount name="Số món" max={max} value={qty} set={many}/>
 <button className="primary" disabled={!ok} onClick={()=>send('sell',{i,count:n})}>Bán tại tiệm{ok?' · +'+shopPrice(g,i,now)*n+' xu':''}{trend(now)===i?' 🔥':''}</button></div>
 <SegmentedControl size="sm" fullWidth ariaLabel="Nơi nhận" value={target} onChange={to} options={Object.entries(targets)}/>
 <button disabled={!ok} onClick={()=>send('send',{target,i:firstWare+i,count:n})}>Gửi miễn phí tới {targets[target].slice(targets[target].indexOf(' ')+1).toLowerCase()}</button>
 <a href={'/van-chuyen-hang-hoa?don=tailor&to='+(target==='port'?'harbor':target)+'&item='+(firstWare+i)}>🚚 Chở bằng xe tải để nhận thêm cước ↗</a></>}
 </section><section><h2>👔 Đồng phục cho chuỗi</h2>
 {Object.entries(uniforms).map(([k,[icon,name,c,count,uses,text]])=>{const have=g.bag[firstWare+c]
 return <div key={k} className="sw-item"><span>{icon}</span><div><b>{name} · {text}</b><small>{have}/{count} {clothes[c][0]} {clothes[c][1].toLowerCase()} · dùng {uses} lượt{wearing[k]?' · còn '+wearing[k]:''}{clothes[c][5]>level(g)?' · mẫu mở ở cấp '+clothes[c][5]:''}</small></div><button disabled={have<count||wearing[k]>uses*2} onClick={()=>send('uniform',{target:k})}>Tặng</button></div>})}
 </section></div>
}
function Show({g,now,send}){
 const t=theme(g,now),seen=g.show===slot(now),have=Object.keys(g.looks).map(Number)
 const [list,set]=useState([])
 const order=[...have].sort((a,b)=>score(g,[b],now)-score(g,[a],now))
 return <div className="sw-two"><section><Stage looks={list} color={t.color}/>
 <div className="sw-row"><div><b>{colors[t.color][3]}</b><small>Thích màu {colors[t.color][0].toLowerCase()} và {clothes[t.i][1].toLowerCase()} · đổi sau {clock((slot(now)+1)*slotTime-now)}</small></div><strong>🏅 {g.medals}</strong></div>
 <button className="primary" disabled={seen||list.length!==3} onClick={async()=>{if(await send('show',{looks:list}))set([])}}>{seen?'Đã diễn, chờ chủ đề mới':list.length===3?'Mở màn · +'+score(g,list,now)+' xu':'Chọn thêm '+(3-list.length)+' bộ'}</button></section>
 <section><h2>👗 Bộ sưu tập · {have.length}/{clothes.length*8}</h2>
 {have.length<3&&<p>Tự may ít nhất 3 bộ khác mẫu hoặc khác màu để mở màn. Ba mẫu khác nhau được thêm 12 xu.</p>}
 <div className="sw-looks">{order.map(k=>{const i=Math.floor(k/8);return <button key={k} aria-pressed={list.includes(k)} aria-label={clothes[i][1]+' màu '+colors[k%8][0].toLowerCase()} onClick={()=>set(a=>a.includes(k)?a.filter(v=>v!==k):a.length<3?[...a,k]:[...a.slice(1),k])}><Cloth i={i} color={k%8}/><small>{'⭐'.repeat(g.looks[k])}</small></button>})}</div></section></div>
}
export default function Tailor(){
 const sound=useGameSounds('tailor:sound',{flip,match,win})
 const [s,set]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(''),[notice,tell]=useState('')
 const [mode,choose]=useState('calm'),[tab,show]=useState({kho:1,chuoi:3}[new URLSearchParams(location.search).get('tab')]||0),[prep,plan]=useState(null),[now,time]=useState(0)
 const offset=useRef(0),seq=useRef(0),pending=useRef(false),state=useRef(null)
 async function send(op,data={},silent=false){
  if(pending.current)return false
  const id=++seq.current
  if(!silent){pending.current=true;lock(true);warn('');tell('')}
  try{
   const r=await post('tailor/'+op,{...data,rev:state.current?.g.rev})
   if(seq.current!==id)return false
   const up=state.current&&level(r.g)>level(state.current.g)
   offset.current=r.now-Date.now();time(r.now);state.current=r;set(r)
   if(r.message)tell(r.message+(up?' · 🎉 Lên cấp '+level(r.g)+(clothes.some(v=>v[5]===level(r.g))?', mở mẫu mới!':''):''))
   if(op!=='sync')sound.play(op==='show'||up?'win':op==='sew'||op==='sell'?'match':'flip')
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
  if(!await askUser(s.g.job?.fast?'Quay về màn hình bắt đầu? Món đang may được giữ lại nhưng đồng hồ vẫn chạy.':'Quay về màn hình bắt đầu? Món đang may và máy may vẫn được giữ lại.'))return
  seq.current++;state.current=null;set(null);plan(null);warn('');tell('');lock(false);pending.current=false
 }
 if(!s)return <StartScreen path="xuong-may-hanh-phuc" disabled={busy} start={()=>{sound.prepare();send('sync')}}>
 <Choices title="Nhịp may" value={mode} onChange={choose} columns={2} options={[['calm','🍵 Thong thả'],['fast','⚡ Nhanh tay']]}/>
 <small>{mode==='fast'?'May có đồng hồ. Kịp giờ khách trả thêm 25%, trễ giờ không bị phạt.':'Không tính giờ, cứ từ từ tìm đường kim đẹp nhất.'}</small>
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {g}=s,lv=level(g),guests=g.orders.slice(0,guestCount(g,s.pop)),order=prep&&guests.find(o=>o.seed===prep.seed)
 const alert=(error||notice)&&<div className="sw-alert" role="status">{error||notice}</div>
 const top=<><ModeButton onClick={menu}>⚙ Đổi chế độ · {mode==='fast'?'Nhanh tay':'Thong thả'}</ModeButton>
 <div className="sw-top"><BusinessWallet amount={g.coins} game="tailor"/><b>🧵 Cấp {lv}<small>{g.xp}/{nextXp(lv)} kinh nghiệm</small></b><SoundButton sound={sound}/></div></>
 const clear=()=>{warn('');tell('')}
 if(g.job)return <main className="sw-game">{top}{alert}<Sewing key={g.job.seed+':'+g.job.at} {...{g,now,busy}} stitch={()=>sound.play('flip')} finish={strokes=>send('sew',{strokes})}
  drop={async()=>{if(await askUser('Tháo chỉ và bỏ món này? Vải được trả về kho.'))send('drop')}}/></main>
 if(prep&&(prep.free||order))return <main className="sw-game">{top}{alert}<Prep key={prep.seed||0} g={g} order={order||null} fast={mode==='fast'} back={()=>{plan(null);clear()}} start={async d=>{if(await send('cut',d))plan(null)}}/></main>
 const serve=o=>{clear();plan({seed:o.seed})}
 return <main className="sw-game">{top}
 <SegmentedControl className="sw-tabs" size="sm" fullWidth ariaLabel="Mục xưởng may" value={tab} onChange={k=>{show(k);clear()}} options={tabs.map((t,k)=>[k,t])}/>
 {alert}
 <fieldset className="sw-body" disabled={busy}>
 {tab===0&&<div className="sw-home"><Scene {...{g,guests,now,serve}} gather={v=>send('gather',{id:v.id})} shop={()=>{show(2);clear()}}/>
 <div className="sw-panel"><div className="sw-row"><h2>Khách đang chờ</h2><button className="primary" onClick={()=>{clear();plan({free:true})}}>👕 May để bán</button></div>
 {guests.map(o=><div key={o.seed} className="sw-item"><span>{clothes[o.i][0]}</span><div><b>{people[o.who]} · {clothes[o.i][1]}</b><small><i className="sw-chip" style={{background:colors[o.color][1],borderColor:colors[o.color][2]}}/>{colors[o.color][0]} {trims[o.trim][0]} · {o.pay} xu{o.own?' · 🛍️ có vải':''}</small></div>
 <div className="sw-pair"><button className="primary" onClick={()=>serve(o)}>May</button><button disabled={now<g.skip} aria-label={'Mời khách khác thay '+people[o.who]} onClick={()=>send('skip',{order:o.seed})}>🔄</button></div></div>)}
 {visitNote(g,'tailor')&&<small>{visitNote(g,'tailor')}</small>}{decorNote(g,'tailor')&&<small>{decorNote(g,'tailor')}</small>}
 <small>{s.pop<45?<a href="/thi-tran-hanh-phuc">Thị trấn đông dân hơn sẽ có thêm khách ↗</a>:'Tiệm đang rất đông khách.'} Đã may {g.sewn} món, kiếm {g.earned} xu.</small></div></div>}
 {tab===1&&<Stock s={s} send={send}/>}
 {tab===2&&<Shop {...{g,now,send}}/>}
 {tab===3&&<Chain {...{s,send,now}}/>}
 {tab===4&&<Show {...{g,now,send}}/>}
 {tab===5&&<div className="sw-two">{Object.entries(upgrades).map(([key,[icon,name,text,costs]])=>{const cost=costs[g.up[key]]
 return <div key={key} className="sw-item"><span>{icon}</span><div><b>{name} · {g.up[key]}/{costs.length}</b><small>{text}</small></div><button className="primary" disabled={!cost||g.coins<cost} onClick={()=>send('upgrade',{key})}>{cost?cost+' xu':'Tối đa'}</button></div>})}</div>}
 </fieldset></main>
}
