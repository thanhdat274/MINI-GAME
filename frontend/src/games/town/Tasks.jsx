import React from 'react'
import {wares} from '../tailor/clothes.mjs'
import {askUser} from '../../ask'
import {businesses,gifts} from './rules.mjs'
import {works,events,chapters,buyers} from './tales.mjs'
import Views from './Views'
import GameSelect from '../../ui/GameSelect'
const xu=n=>n.toLocaleString('vi')
const icon=k=>businesses[k]?.[2]||'🏡'
const left=ms=>{const h=Math.max(0,Math.ceil(ms/3600000));return h>=48?Math.floor(h/24)+' ngày':h+' giờ'}
const Bar=({have,goal})=><i className="tw-bar"><em style={{width:Math.min(100,have/goal*100)+'%'}}/></i>
const Go=({to})=>businesses[to]?<a href={'/'+businesses[to][1]}>Mở</a>:<a href="?tab=kho">Kho</a>
// Mục Nhiệm vụ: lễ hội của tuần, chuỗi nhiệm vụ đang làm và hợp đồng lớn.
export default function Tasks({s,ask,now}){
 if(!s)return <p>Đang mở sổ nhiệm vụ…</p>
 const {event:e,story,deals}=s,[sign,name,,prize]=events[e.season],p=e.party
 const ch=chapters[story.n%chapters.length],on=deals.on,owned=events.map((v,k)=>k).filter(k=>s.gifts.includes(events[k][3]))
 const fed=p.food>=p.cost&&p.goods>=p.cost
 return <div className="tw-quest"><Views label="Loại nhiệm vụ" names={['Lễ hội','Chuỗi nhiệm vụ','Hợp đồng']}>
 <div className="tw-item">
 <div className="tw-row"><b>{sign} {name}</b><span>Còn {left(e.ends-now)}</span></div>
 <small>{e.hot.map(i=>wares[i][0]).join(' ')} tính gấp đôi. Tiến độ bắt đầu khi bạn mở thị trấn trong tuần.</small>
 <ul className="tw-goals">{e.tasks.map(t=><li key={t.key}><span>{icon(t.key)}</span><div><b>{works[t.key]}</b><Bar have={t.have} goal={t.goal}/></div><small>{t.have}/{t.goal}</small>
  {t.got?<strong aria-label="Đã nhận thưởng">✓</strong>:t.have>=t.goal?<button className="primary" onClick={()=>ask('claim',{key:t.key})}>+{xu(e.pay)}</button>:<Go to={t.key}/>}</li>)}</ul>
 <div className="tw-card"><b>🎉 Mở hội cho cư dân{p.got?'':' · '+xu(p.pay)+' xu'}</b>
 {p.got?<span>Tuần này đã mở hội. Hẹn gặp ở lễ hội tuần sau!</span>:<>
 <span>{s.gifts.includes(prize)?'Bạn đã có quà mùa này nên được gấp đôi xu.':'Quà: '+gifts[prize][2]+' '+gifts[prize][0].toLowerCase()+' và '+events[e.season][4].toLowerCase()+' cho cư dân.'} Tốn {p.cost} suất lương thực (có {p.food}) và {p.cost} suất hàng chế biến (có {p.goods}).</span>
 <button className="primary" disabled={!p.ready||!fed} onClick={()=>ask('party')}>{!p.ready?'Xong 13 việc để mở hội':fed?'Mở hội':'Cần thêm suất ăn, hàng hóa'}</button></>}
 </div>
 {owned.length>0&&<div className="tw-row"><span>Trang phục cư dân</span><GameSelect ariaLabel="Trang phục cư dân" value={s.hat} options={[[-1,'Ngày thường'],...owned.map(k=>[k,events[k][0]+' '+events[k][4]])]} onChange={v=>ask('wear',{value:Number(v)})}/></div>}
 </div>
 <div className="tw-item">
 <div className="tw-row"><b>{ch[0]} Chương {story.n%chapters.length+1}: {ch[1]}</b><span>{story.n>=chapters.length?'Vòng '+(Math.floor(story.n/chapters.length)+1):''}</span></div>
 <small>{ch[2]}</small>
 <ol className="tw-goals tw-steps">{story.steps.map(([k,n],i)=>{
  const here=i===story.step
  return <li key={i} className={here?'tw-have':i<story.step?'':'tw-later'}><span>{icon(k)}</span><div><b>{works[k]}</b>{here&&<Bar have={story.have} goal={story.goal}/>}</div><small>{here?story.have+'/':''}{n}</small>
   {i<story.step?<strong aria-label="Đã xong">✓</strong>:!here?<strong aria-label="Chưa mở">🔒</strong>:story.have>=story.goal?<button className="primary" onClick={()=>ask('step')}>+{xu(story.pay)}</button>:<Go to={k}/>}</li>
 })}</ol>
 <small>Xong chương nhận thêm {xu(story.prize)} xu.{s.gifts.includes('goldgate')?'':' Xong cả '+chapters.length+' chương được 👑 cổng vàng.'}</small>
 </div>
 <div className="tw-item">
 {on?<div className="tw-card"><div className="tw-row"><b>{buyers[on.who].join(' ')}</b><span>Còn {left(on.until-now)}</span></div>
 <ul className="tw-goals">{on.items.map(([i,n],k)=><li key={i}><span>{wares[i][0]}</span><div><b>{wares[i][1]}</b><Bar have={on.given[k]} goal={n}/></div><small>{on.given[k]}/{n}</small><small>Kho có {on.have[k]}</small></li>)}</ul>
 <div className="tw-row"><button className="primary" disabled={!on.have.some(Boolean)} onClick={()=>ask('give')}>{on.have.some(Boolean)?'Giao hàng đang có':'Kho chưa có hàng'}</button><button onClick={async()=>{if(await askUser('Dừng hợp đồng này? Phần đã giao được trả theo giá thường.'))ask('drop')}}>Dừng</button></div>
 <small>Giao đủ nhận {xu(on.pay)} xu. Hàng lấy từ trại, nhà máy, xưởng may và cảng.</small></div>
 :<small>Chọn một hợp đồng. Bạn có 24 giờ để giao đủ, giá cao hơn 50%.</small>}
 <ul className="tw-deals">{deals.list.map((d,k)=><li key={k} className="tw-card"><div className="tw-row"><b>{buyers[d.who].join(' ')}</b><b>{xu(d.pay)} xu</b></div>
 <div className="tw-row"><span>{d.items.map(([i,n],j)=><span key={i} title={wares[i][1]}>{wares[i][0]} <span className="tw-sr">{wares[i][1]} </span>{d.have[j]}/{n}</span>)}</span>{!on&&<button onClick={()=>ask('take',{value:k})}>Nhận</button>}</div></li>)}</ul>
 <small>{deals.idle?'Hãy mở nông trại, nhà máy hoặc xưởng may để có hợp đồng.':(deals.list.length?'':'Hết hợp đồng hôm nay. ')+'Mỗi ngày có ba hợp đồng mới.'}</small>
 </div>
 </Views></div>
}
