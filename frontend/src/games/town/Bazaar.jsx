import React,{useEffect,useRef,useState} from 'react'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import {read,save} from '../../storage'
import {wares} from '../tailor/clothes.mjs'
import {minPop,maxPosts,maxCount,giftCap,askCap,lowest,highest,payout,notes,coopNames,coopCost,coopSize,shipsPerWeek,heartsPerWeek,weekEnds,prize} from './trade.mjs'
import Views from './Views'

const xu=n=>n.toLocaleString('vi')
const left=ms=>{const h=Math.max(0,Math.ceil(ms/3600000));return h>=48?Math.floor(h/24)+' ngày':h+' giờ'}
const size=5
const label=(i,n)=>n+' '+wares[i][0]+' '+wares[i][1].toLowerCase()
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const told=p=>({
 sold:()=>p.sender+' mua '+label(p.item,p.count)+' · '+xu(p.coins)+' xu',
 bought:()=>p.sender+' giao '+label(p.item,p.count),
 help:()=>p.sender+' góp giúp '+label(p.item,p.count),
 gift:()=>p.sender+' tặng '+label(p.item,p.count)+'. '+(notes[p.note]||''),
 back:()=>'Trả lại '+(p.item===null?xu(p.coins)+' xu':label(p.item,p.count)),
 ship:()=>'Thưởng tàu chung · '+xu(p.coins)+' xu',
 prize:()=>'Hạng '+p.count+' thi đua tuần trước · '+xu(p.coins)+' xu'
})[p.kind]?.()||'Gói hàng'
function Count({n,max,set,unit='món',step=1,min=1}){
 return <div className="tw-row tw-count"><button aria-label={'Bớt '+unit} disabled={n<=min} onClick={()=>set(clamp(n-step,min,max))}>−</button><b aria-live="polite">{xu(n)} {unit}</b><button aria-label={'Thêm '+unit} disabled={n>=max} onClick={()=>set(clamp(n+step,min,max))}>+</button></div>
}
function Pick({value,set,list,name}){
 return <select aria-label={name} value={value} onChange={e=>set(Number(e.target.value))}>{list.map(([i,text])=><option key={i} value={i}>{text}</option>)}</select>
}
const friendKey='town:friends'
const known=()=>{try{const v=JSON.parse(read(friendKey));return Array.isArray(v)?v:[]}catch{return []}}
// Mục Chợ: mua bán, quà và hộp thư, hợp tác xã, thi đua tuần. Máy chủ giữ hàng và tiền, ở đây chỉ hiện và gửi lệnh.
export default function Bazaar({refresh,play,now,share,visit}){
 const [s,set]=useState(null),[msg,tell]=useState(''),[bad,warn]=useState(''),[busy,lock]=useState(false)
 const [kind,side]=useState('sell'),[only,filter]=useState(-1),[page,turn]=useState(0),[pick,hold]=useState(null)
 const [form,draft]=useState(null),[gift,wrap]=useState({item:-1,count:1,note:0,to:''}),[friends,meet]=useState(known)
 const [code,type]=useState(''),[name,call]=useState(0),[loading,choose]=useState(null)
 const view=useRef({});view.current={kind:kind==='mine'?'sell':kind,only}
 const pending=useRef(false),seq=useRef(0)
 async function send(op='sync',data={}){
  const act=op!=='sync',id=++seq.current
  if(act){if(pending.current)return false;pending.current=true;lock(true);tell('');warn('')}
  let ok=false
  try{
   const r=await post('trade/'+op,{...view.current,...data})
   ok=true
   if(act||id===seq.current)set(r)
   if(r.message){tell(r.message);play(/xu|quà|thưởng/.test(r.message)?'win':'match')}
  }catch(e){if(act||!s)warn(errorText(e))}
  if(act){pending.current=false;lock(false);refresh();if(!ok)send()}
  return ok
 }
 useEffect(()=>{send()},[kind,only])
 useEffect(()=>{
  const timer=setInterval(()=>!document.hidden&&!pending.current&&send(),8000)
  return ()=>{clearInterval(timer);seq.current++}
 },[])
 if(!s)return <p role="status">{bad||'Đang mở chợ…'}</p>
 const {coop,contest}=s,small=!s.able
 const shown=(kind==='mine'?s.near.filter(t=>t.mine):[...s.near.filter(t=>t.kind===kind&&!t.mine&&t.direct&&(only<0||t.item===only)),...s.open])
 const pages=Math.max(1,Math.ceil(shown.length/size)),at=Math.min(page,pages-1)
 const t=pick&&[...s.near,...s.open].find(v=>v.id===pick.id),most=t?Math.min(t.left,maxCount,t.kind==='sell'?Math.floor(s.money/Math.max(1,t.price)):s.held[t.item]):0
 const n=t?clamp(pick.count,1,Math.max(1,most)):1
 const owned=s.held.flatMap((v,i)=>v?[[i,wares[i][0]+' '+wares[i][1]+' ('+v+')']]:[])
 const every=wares.map((v,i)=>[i,v[0]+' '+v[1]])
 const pals=[...(coop?.members.filter(v=>!v.me)||[]),...friends.filter(f=>!coop?.members.some(v=>v.code===f.code))]
 const present=owned.some(([i])=>i===gift.item)?gift.item:owned[0]?.[0]
 const wraps=present===undefined?0:Math.min(s.held[present],maxCount,Math.floor(s.gift/wares[present][2]))
 const asks=s.near.filter(v=>v.kind==='ask')
 function start(k){
  const item=k==='sell'?owned[0]?.[0]??0:0
  hold(null);draft({kind:k,item,count:1,price:wares[item][2],to:''})
 }
 const formMax=!form?1:form.kind==='ask'?askCap:form.kind==='sell'?Math.min(maxCount,s.held[form.item]):Math.min(maxCount,Math.floor(s.money/form.price))
 const formCount=form?clamp(form.count,1,Math.max(1,formMax)):1
 async function publish(){if(await send('post',{...form,count:formCount,to:form.to||undefined})){draft(null);if(form.kind!=='ask')side('mine')}}
 async function remember(){
  const ok=!pals.some(v=>v.code===code)
  const next=[{code,name:'Bạn '+code},...friends.filter(v=>v.code!==code)].slice(0,12)
  if(ok){meet(next);save(friendKey,JSON.stringify(next))}
  wrap(v=>({...v,to:code}));type('')
 }
 const choosePal=(value,set,any)=><select aria-label="Chọn người nhận" value={value} onChange={e=>set(e.target.value)}><option value="">{any||'Chọn người nhận'}</option>{pals.map(v=><option key={v.code} value={v.code}>{v.name}</option>)}</select>
 const tip=small&&<p className="tw-warn">Thị trấn cần {minPop} cư dân để buôn bán. Hiện có {s.pop}. Bạn vẫn nhận được quà và vào hợp tác xã.</p>
 const deal=t&&<div className="tw-card"><div className="tw-row"><b>{wares[t.item][0]} {wares[t.item][1]}</b><span>{t.name}</span></div>
 {t.mine?<><span>Còn {t.left} món{t.price?', giá '+xu(t.price)+' xu':''}. Hết hạn sau {left(t.until-now)}.</span><div className="tw-row"><button onClick={()=>send('cancel',{id:t.id}).then(ok=>ok&&hold(null))}>Gỡ tin</button><button onClick={()=>hold(null)}>Đóng</button></div></>
 :<>{most>0?<Count n={n} max={most} set={count=>hold({...pick,count})}/>:<span>{t.kind==='sell'?'Ví chưa đủ xu.':'Kho của bạn chưa có món này.'}</span>}
 <div className="tw-row"><button className="primary" disabled={!most||small} onClick={()=>send('fill',{id:t.id,count:n,price:t.price}).then(ok=>ok&&hold(null))}>{t.kind==='sell'?'Mua · '+xu(n*t.price)+' xu':t.kind==='ask'?'Góp '+n+' món':'Bán · nhận '+xu(payout(n*t.price))+' xu'}</button><button onClick={()=>hold(null)}>Đóng</button></div></>}</div>
 const line=v=><li key={v.id}><button onClick={()=>{draft(null);hold({id:v.id,count:1})}} aria-pressed={pick?.id===v.id} aria-label={(v.kind==='sell'?'Bán ':v.kind==='buy'?'Mua ':'Nhờ góp ')+wares[v.item][1]+', '+v.left+' món, '+v.name}><b>{wares[v.item][0]} {wares[v.item][1]}</b><span>{v.mine?(v.kind==='sell'?'Đang bán':v.kind==='buy'?'Cần mua':'Nhờ góp'):(v.direct?'💌 ':'')+v.name}</span><strong>{v.left} × {v.price?xu(v.price)+' xu':'🤝'}</strong></button></li>
 const ship=coop?.ship,row=loading!==null&&ship?.items[loading],space=row?Math.min(row[1]-ship.have[loading],s.held[row[0]]):0,cargo=row?clamp(pick?.cargo||space,1,Math.max(1,space)):1
 return <div className="tw-trade">
 {(bad||msg)&&<button className="tw-note" role="status" onClick={()=>{warn('');tell('')}}>{bad||msg} ×</button>}
 <fieldset disabled={busy}><Views label="Mục giao thương" names={['Mua bán',<>Quà{s.parcels.length>0&&<em className="tw-dot" aria-label={s.parcels.length+' gói chờ nhận'}>{s.parcels.length}</em>}</>,'Nhóm','Thi đua']}>
 <div className="tw-item"><b className="tw-big">🛒 Chợ chung</b>{tip}
 <div className="tw-tabs">{[['sell','Đang bán'],['buy','Cần mua'],['mine','Tin của tôi']].map(([k,text])=><button key={k} aria-pressed={kind===k} onClick={()=>{side(k);turn(0);hold(null)}}>{text}</button>)}</div>
 {form&&form.kind!=='ask'?<div className="tw-card"><b>{form.kind==='sell'?'Đăng bán':'Đặt mua'}</b>
  <Pick name="Món hàng" value={form.item} list={form.kind==='sell'?owned:every} set={item=>draft({...form,item,count:1,price:wares[item][2]})}/>
  <Count n={formCount} max={Math.max(1,formMax)} set={count=>draft({...form,count})}/>
  <Count unit="xu mỗi món" n={form.price} min={lowest(form.item)} max={highest(form.item)} step={Math.max(1,Math.round(wares[form.item][2]/20))} set={price=>draft({...form,price})}/>
  {choosePal(form.to,to=>draft({...form,to}),'Mọi người')}
  <small>{form.kind==='sell'?'Bán hết nhận '+xu(payout(formCount*form.price))+' xu sau phí chợ 5%.':'Giữ trước '+xu(formCount*form.price)+' xu từ ví.'} Giá gốc {xu(wares[form.item][2])} xu. Tin treo 48 giờ.</small>
  <div className="tw-row"><button className="primary" disabled={small||formMax<1} onClick={publish}>Đăng tin</button><button onClick={()=>draft(null)}>Hủy</button></div></div>
 :t&&t.kind!=='ask'?deal:<>
 {kind!=='mine'&&<Pick name="Lọc món hàng" value={only} list={[[-1,'Mọi món'],...every]} set={v=>{filter(v);turn(0)}}/>}
 {shown.length?<ul className="tw-list tw-offers">{shown.slice(at*size,at*size+size).map(v=>line(v))}</ul>:<p>{kind==='mine'?'Bạn chưa đăng tin nào.':kind==='sell'?'Chưa ai bán món này. Bạn hãy đăng tin đầu tiên!':'Chưa ai cần mua món này.'}</p>}
 {pages>1&&<div className="tw-row tw-count"><button aria-label="Trang trước" disabled={!at} onClick={()=>turn(at-1)}>◀</button><b>Trang {at+1}/{pages}</b><button aria-label="Trang sau" disabled={at===pages-1} onClick={()=>turn(at+1)}>▶</button></div>}
 <div className="tw-row"><button disabled={small||!owned.length||s.near.filter(v=>v.mine).length>=maxPosts} onClick={()=>start('sell')}>＋ Đăng bán</button><button disabled={small||s.near.filter(v=>v.mine).length>=maxPosts} onClick={()=>start('buy')}>＋ Đặt mua</button></div></>}
 </div>
 <div className="tw-item"><b className="tw-big">🎁 Quà và hộp thư</b>
 {s.parcels.length?<div className="tw-card"><ul className="tw-mail">{s.parcels.slice(0,4).map(p=><li key={p.id}>{told(p)}</li>)}</ul>{s.parcels.length>4&&<small>và {s.parcels.length-4} gói nữa</small>}<button className="primary" onClick={()=>send('open')}>Nhận hết</button></div>:<small>Hộp thư trống. Quà, tiền bán hàng và hàng đặt mua sẽ tới đây.</small>}
 <b>Tặng hàng cho bạn</b>
 {choosePal(gift.to,to=>wrap({...gift,to}))}
 <div className="tw-row"><input className="tw-code" inputMode="numeric" maxLength={6} aria-label="Mã thị trấn của bạn bè" placeholder="Mã 6 số" value={code} onChange={e=>type(e.target.value.replace(/\D/g,''))}/><button disabled={code.length!==6||code===s.code} onClick={remember}>Thêm bạn</button></div>
 {owned.length?<><Pick name="Món quà" value={present} list={owned} set={item=>wrap({...gift,item,count:1})}/>
 <Count n={clamp(gift.count,1,Math.max(1,wraps))} max={Math.max(1,wraps)} set={count=>wrap({...gift,count})}/>
 <Pick name="Lời nhắn" value={gift.note} list={notes.map((v,i)=>[i,v])} set={note=>wrap({...gift,note})}/>
 <button className="primary" disabled={small||!gift.to||!wraps} onClick={()=>send('gift',{to:gift.to,item:present,count:clamp(gift.count,1,wraps),note:gift.note})}>Gửi quà</button></>:<small>Kho chưa có món nào để tặng.</small>}
 <small>Hôm nay còn tặng được {xu(s.gift)}/{giftCap} xu tiền hàng.</small>
 <div className="tw-row"><span>Mã của bạn <b>{s.code}</b></span><button onClick={share}>Mời bạn bè</button></div>
 </div>
 <div className="tw-item">{coop?<>
 <div className="tw-row"><b className="tw-big">{coopNames[coop.name].join(' ')}</b><span>Mã mời <b>{coop.code}</b></span></div>
 <div className="tw-card"><div className="tw-row"><b>🚢 Tàu chung {ship.trip+1}/{shipsPerWeek}</b><span>Còn {left(weekEnds(now)-now)}</span></div>
 {ship.done?<span>Tuần này nhóm đã chở xong cả {shipsPerWeek} tàu. Hẹn tuần sau!</span>:row?<><span>{wares[row[0]].slice(0,2).join(' ')} · cần thêm {row[1]-ship.have[loading]}, bạn có {s.held[row[0]]}</span>{space>0&&<Count n={cargo} max={space} set={n=>hold({cargo:n})}/>}
 <div className="tw-row"><button className="primary" disabled={!space} onClick={()=>send('load',{k:loading,count:cargo,week:ship.week,trip:ship.trip}).then(()=>{choose(null);hold(null)})}>{space?'Góp · '+xu(cargo*wares[row[0]][2])+' xu':'Kho chưa có món này'}</button><button onClick={()=>{choose(null);hold(null)}}>Đóng</button></div></>
 :<ul className="tw-goals">{ship.items.map(([i,n],k)=><li key={k}><span>{wares[i][0]}</span><div><b>{wares[i][1]}</b><i className="tw-bar"><em style={{width:ship.have[k]/n*100+'%'}}/></i></div><small>{ship.have[k]}/{n}</small>{ship.have[k]<n?<button onClick={()=>{hold(null);choose(k)}}>Góp</button>:<strong aria-label="Đã đủ">✓</strong>}</li>)}</ul>}
 {!ship.done&&<small>Góp hàng nhận tiền ngay. Tàu đầy, ai góp được thưởng thêm 60% phần đã góp. Bạn đã góp {xu(ship.mine)} xu.</small>}</div>
 {t?.kind==='ask'?deal:form?.kind==='ask'?<div className="tw-card"><b>Nhờ cả nhóm góp hàng</b><Pick name="Món cần nhờ" value={form.item} list={every} set={item=>draft({...form,item})}/><Count n={formCount} max={askCap} set={count=>draft({...form,count})}/><div className="tw-row"><button className="primary" onClick={publish}>Gửi lời nhờ</button><button onClick={()=>draft(null)}>Hủy</button></div></div>
 :<>{asks.length>0&&<ul className="tw-list tw-offers">{asks.slice(0,4).map(v=>line(v))}</ul>}{!asks.some(v=>v.mine)&&<button onClick={()=>start('ask')}>🤝 Nhờ nhóm góp hàng</button>}</>}
 <ul className="tw-rank">{coop.members.map(v=><li key={v.code} className={v.me?'tw-me':''}><span>{v.boss?'👑':'🧑‍🌾'}</span><b>{v.name}</b><span>{xu(v.given)}{coop.boss&&!v.me?<button className="tw-x" aria-label={'Mời '+v.name+' ra khỏi nhóm'} onClick={async()=>{if(await askUser('Mời '+v.name+' ra khỏi nhóm?'))send('kick',{code:v.code})}}>✕</button>:''}</span></li>)}</ul>
 <div className="tw-row"><small>{coop.members.length}/{coopSize} người · {coop.wins} tàu đã chở</small><button className="tw-slim" onClick={async()=>{if(await askUser('Rời hợp tác xã? Phần đã góp cho tàu vẫn được thưởng.'))send('leave')}}>Rời nhóm</button></div>
 </>:<><b className="tw-big">🤝 Hợp tác xã</b><span>Vào nhóm để nhờ nhau góp hàng và cùng chất đầy tàu xuất khẩu lớn mỗi tuần.</span>
 {s.coops.length>0&&<><b>Nhóm đang nhận người</b><ul className="tw-tips">{s.coops.slice(0,4).map(c=><li key={c.code}><span><b>{coopNames[c.name].join(' ')}</b><small>{c.size}/{coopSize} người · {c.wins} tàu</small></span><button onClick={()=>send('join',{code:c.code})}>Vào nhóm</button></li>)}</ul></>}
 <div className="tw-row"><input className="tw-code" inputMode="numeric" maxLength={6} aria-label="Mã hợp tác xã" placeholder="Mã nhóm 6 số" value={code} onChange={e=>type(e.target.value.replace(/\D/g,''))}/><button disabled={code.length!==6} onClick={()=>send('join',{code}).then(ok=>ok&&type(''))}>Vào bằng mã</button></div>
 <b>Lập nhóm mới</b><Pick name="Tên hợp tác xã" value={name} list={coopNames.map((v,i)=>[i,v.join(' ')])} set={call}/><button className="primary" disabled={small||s.money<coopCost} onClick={()=>send('found',{name})}>Thành lập · {coopCost} xu</button></>}
 </div>
 <div className="tw-item"><div className="tw-row"><b className="tw-big">🏆 Giàu đẹp nhất tuần</b><span>Còn {left(weekEnds(now)-now)}</span></div>
 <div className="tw-sum tw-two"><span>Đẹp<b>{contest.beauty}</b></span><span>Giàu<b>{contest.wealth}</b></span></div>
 {!contest.entered&&<><button className="primary" disabled={small} onClick={()=>send('enter')}>Ghi danh thị trấn</button><small>Ghi danh thì người khác thấy tên, điểm và ghé thăm được thị trấn của bạn.</small></>}
 {contest.board.length?<ol className="tw-rank tw-board">{contest.board.map(v=><li key={v.code} className={v.me?'tw-me':''}><span>{['🥇','🥈','🥉'][v.place-1]||v.place}</span>{v.me?<b>{v.name}</b>:<button onClick={()=>visit(v.code)} aria-label={'Ghé thăm '+v.name}>{v.name}</button>}<span>{v.score}</span>{v.me?<span>❤ {v.hearts}</span>:<button disabled={small||!!v.loved||contest.gave>=heartsPerWeek} aria-label={'Tặng tim cho '+v.name} onClick={()=>send('heart',{code:v.code})}>{v.loved?'❤':'♡'} {v.hearts}</button>}</li>)}</ol>:<p>Tuần này chưa ai ghi danh.</p>}
 <small>Từ ba người ghi danh, ba hạng đầu nhận {[1,2,3].map(k=>prize(k,3)).join(', ')} xu; các hạng khác {prize(9,9)} xu. Mỗi tuần bạn tặng được {heartsPerWeek} tim, mỗi tim 5 điểm.</small>
 </div>
 </Views></fieldset></div>
}
