import React,{useEffect,useRef,useState} from 'react'
import SegmentedControl from '../../ui/SegmentedControl'
import {post,errorText} from '../../site'
import {businesses,worth} from './rules.mjs'
import Views from './Views'

const names={town:['Thị trấn','🏡'],...Object.fromEntries(Object.entries(businesses).map(([k,v])=>[k,[v[0],v[2]]]))}
const full=n=>n.toLocaleString('vi'),short=n=>n>=1e6?(n/1e6).toLocaleString('vi',{maximumFractionDigits:1})+'tr':n>=10000?(n/1000).toLocaleString('vi',{maximumFractionDigits:1})+'k':full(n)
const signed=n=>(n>0?'+':n<0?'−':'')+full(Math.abs(n))
const spans=[['today','Hôm nay'],['week','7 ngày'],['month','30 ngày']]
const date=d=>{const t=new Date(d*86400000);return t.getUTCDate()+'/'+(t.getUTCMonth()+1)}
// Gộp sổ thành cột theo thời gian và tổng theo từng cơ sở cho khoảng đang xem.
function group(book,span){
 const day=span==='today',count=day?24:span==='week'?7:30,first=day?0:book.today-count+1
 const bars=Array.from({length:count},(_,k)=>({label:day?k+'h':date(first+k),income:0,expense:0})),games={}
 for(const [at,game,income,expense] of day?book.hours:book.days){
  const bar=bars[at-first]
  if(!bar)continue
  bar.income+=income;bar.expense+=expense
  const v=games[game]??={income:0,expense:0}
  v.income+=income;v.expense+=expense
 }
 return {bars,games:Object.entries(names).map(([k])=>({key:k,...games[k]||{income:0,expense:0}})).map(v=>({...v,profit:v.income-v.expense})).sort((a,b)=>b.profit-a.profit)}
}
function nice(n){
 if(n<=4)return 4
 const p=10**Math.floor(Math.log10(n))
 return [1,2,4,6,8,10].map(v=>v*p).find(v=>v>=n)
}
function Chart({bars}){
 const [on,hover]=useState(null),box=useRef(null)
 const [width,fit]=useState(340)
 useEffect(()=>{
  const watch=new ResizeObserver(([e])=>fit(Math.max(240,Math.round(e.contentRect.width))))
  watch.observe(box.current)
  return ()=>watch.disconnect()
 },[])
 const H=150,left=44,top=max(bars),band=(width-left)/bars.length,thick=Math.min(18,Math.max(2,(band-4)/2)),y=v=>H-v/top*(H-12)
 const column=(x,v)=>{const h=H-y(v),r=Math.min(4,thick/2,h);return 'M'+x+' '+H+'v'+-(h-r)+'q0 '+-r+' '+r+' '+-r+'h'+(thick-2*r)+'q'+r+' 0 '+r+' '+r+'v'+(h-r)+'Z'}
 const every=Math.ceil(bars.length/Math.floor((width-left)/44)),v=on!==null&&bars[on]
 return <div className="tw-chart" ref={box} onPointerLeave={()=>hover(null)}>
 <svg width={width} height={H+20} role="img" aria-label="Biểu đồ thu chi theo thời gian">
 {[0,.5,1].map(k=><g key={k}><path d={'M'+left+' '+y(top*k)+'H'+width} className="tw-grid-line"/><text x={left-6} y={y(top*k)+4} textAnchor="end">{short(top*k)}</text></g>)}
 {bars.map((b,k)=>{
  const x=left+band*k+(band-2*thick-2)/2
  return <g key={k} tabIndex="0" aria-label={b.label+': thu '+full(b.income)+', chi '+full(b.expense)} onPointerEnter={()=>hover(k)} onPointerDown={()=>hover(k)} onFocus={()=>hover(k)} onBlur={()=>hover(null)}>
  <rect x={left+band*k} width={band} height={H} className={on===k?'tw-band':''} fill="transparent"/>
  {b.income>0&&<path d={column(x,b.income)} className="tw-in"/>}{b.expense>0&&<path d={column(x+thick+2,b.expense)} className="tw-out"/>}
  {k%every===0&&<text x={left+band*(k+.5)} y={H+15} textAnchor="middle">{b.label}</text>}
  </g>
 })}
 </svg>
 {v&&<div className="tw-tip" style={{left:Math.max(0,Math.min(width-150,left+band*(on+.5)-75))}}><small>{v.label}</small><span><i className="tw-key-in"/><b>{full(v.income)}</b> Thu</span><span><i className="tw-key-out"/><b>{full(v.expense)}</b> Chi</span></div>}
 </div>
}
const max=bars=>nice(Math.max(...bars.map(b=>Math.max(b.income,b.expense))))
export default function Finance({g,chain,request}){
 const [book,set]=useState(null),[span,pick]=useState('week'),[table,toggle]=useState(false),[error,warn]=useState('')
 const [name,call]=useState(g.goal?.name||''),[amount,aim]=useState(String(g.goal?.amount||''))
 useEffect(()=>{
  let live=true
  post('town/finance',{}).then(r=>{if(live){set(r);warn('')}},e=>{if(live)warn(errorText(e))})
  return ()=>{live=false}
 // Đọc lại khi tiền trong ví hoặc cách hiện tên đổi.
 },[g.coins,g.hidden])
 const estate=worth(g),total=g.coins+chain.value+estate
 const data=book&&group(book,span),sum=key=>data.bars.reduce((s,b)=>s+b[key],0)
 const income=data?sum('income'):0,expense=data?sum('expense'):0,best=data?.games[0],peak=data?Math.max(1,...data.games.map(v=>Math.abs(v.profit))):1
 const part=g.goal?Math.min(100,Math.floor(g.coins/g.goal.amount*100)):0
 return <>
 {error&&<p role="alert">{error}</p>}
 <Views label="Mục tài chính" names={['Thu chi','Tài sản','Xếp hạng']}>
 <div className="tw-item">
  <SegmentedControl className="tw-tabs" size="sm" fullWidth ariaLabel="Khoảng thời gian" value={span} onChange={pick} options={spans}/>
  {data?<>
  <div className="tw-sum"><span><i className="tw-key-in"/>Thu<b>{full(income)}</b></span><span><i className="tw-key-out"/>Chi<b>{full(expense)}</b></span><span>Lợi nhuận<b>{signed(income-expense)}</b></span></div>
  {table?<div className="tw-table"><table><thead><tr><th>Lúc</th><th>Thu</th><th>Chi</th><th>Lãi</th></tr></thead><tbody>{data.bars.filter(b=>b.income||b.expense).reverse().map(b=><tr key={b.label}><th>{b.label}</th><td>{full(b.income)}</td><td>{full(b.expense)}</td><td>{signed(b.income-b.expense)}</td></tr>)}</tbody></table>{!income&&!expense&&<p>Chưa có khoản thu chi nào.</p>}</div>:<Chart bars={data.bars}/>}
  <div className="tw-row"><small>{best.profit>0?'🏆 Kiếm nhiều nhất: '+names[best.key][0]:'Sổ ghi từ lúc thị trấn có bản 2.0.'}</small><button onClick={()=>toggle(!table)}>{table?'Xem biểu đồ':'Xem bảng'}</button></div>
  </>:!error&&<p>Đang mở sổ…</p>}
 </div>
 <div className="tw-item">
  <div className="tw-sum"><span>Ví chung<b>{full(g.coins)}</b></span><span>Hàng tồn<b>{full(chain.value)}</b></span><span>Công trình<b>{full(estate)}</b></span></div>
  <b>Tổng tài sản · {full(total)} xu</b>
  {data&&<ul className="tw-profit" aria-label="Lợi nhuận từng cơ sở">{data.games.map(v=><li key={v.key}><span>{names[v.key][1]} {names[v.key][0]}</span><i><em className={v.profit<0?'tw-loss':''} style={{width:Math.abs(v.profit)/peak*100+'%'}}/></i><b>{signed(v.profit)}</b></li>)}</ul>}
  <small>Lợi nhuận từng cơ sở trong {spans.find(v=>v[0]===span)[1].toLowerCase()}</small>
 </div>
 <div className="tw-item">
  {g.goal?<><div className="tw-row"><b>🎯 {g.goal.name}</b><span>{part}%</span></div>
  <div className="tw-meter" role="progressbar" aria-label="Mục tiêu tiết kiệm" aria-valuenow={part} aria-valuemin="0" aria-valuemax="100"><em style={{width:part+'%'}}/></div>
  <div className="tw-row"><small>{part===100?'🎉 Đã đủ tiền!':'Còn thiếu '+full(g.goal.amount-g.coins)+' xu'}</small><button onClick={()=>request('goal',{amount:0})}>Đặt mục tiêu khác</button></div></>
  :<form className="tw-goal" onSubmit={e=>{e.preventDefault();request('goal',{title:name,amount:Number(amount)})}}>
  <b>🎯 Mục tiêu tiết kiệm</b><input aria-label="Tên mục tiêu" placeholder="Để dành mua gì?" maxLength={24} value={name} onChange={e=>call(e.target.value)}/><input aria-label="Số xu cần có" placeholder="Số xu" inputMode="numeric" maxLength={8} value={amount} onChange={e=>aim(e.target.value.replace(/\D/g,''))}/><button className="primary" disabled={Number(amount)<100}>Đặt</button></form>}
  <div className="tw-row"><b>💎 Tỷ phú{book?' · '+full(book.players)+' người':''}</b><button aria-pressed={!!g.hidden} onClick={()=>request('hide',{on:!g.hidden})}>{g.hidden?'Hiện tên tôi':'Ẩn tên tôi'}</button></div>
  {book&&<ol className="tw-rank">{book.rank.map(v=><li key={v.place} className={v.me?'tw-me':''}><span>{['🥇','🥈','🥉'][v.place-1]||v.place}</span><b>{v.name}{v.me?' (bạn)':''}</b><span>{full(v.money)}</span></li>)}</ol>}
 </div>
 </Views></>
}
