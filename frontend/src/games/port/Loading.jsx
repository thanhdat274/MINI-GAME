import React,{useState,useEffect,useRef} from 'react'
import GameSelect from '../../ui/GameSelect'
import {read,save} from '../../storage'
import {wares as products} from '../tailor/clothes.mjs'
import {Face,colors,shades} from './Cover'
import {clock} from './Scene'
import {deck,turn,cover,taken,snap,needs,quote,liked,fashion,places,seas,classes,maxVoyages} from './rules.mjs'

const key='port:draft'
// Cách xếp dở của từng tàu, giữ trên trình duyệt.
function drafts(){try{return JSON.parse(read(key))||{}}catch{return {}}}
const W=46,H=40,U=15
// Một thùng hàng: mặt trên nhô lên, mặt trước chỉ vẽ ở cạnh không bị chính nó che.
function Cargo({cells,k,item,on,ghost}){
 const has=(x,y)=>cells.some(c=>c[0]===x&&c[1]===y),c=k%8
 const [fx,fy]=cells.at(-1),[ix,iy]=cells[0]
 return <g opacity={ghost?.55:1}>
 {cells.map(([x,y])=>{
  const X=x*W,Y=y*H-U,edge='M'+[!has(x,y-1)&&`${X} ${Y}h${W}`,!has(x+1,y)&&`${X+W} ${Y}v${H}`,!has(x,y+1)&&`${X} ${Y+H}h${W}`,!has(x-1,y)&&`${X} ${Y}v${H}`].filter(Boolean).join('M')
  return <g key={x+','+y}>
  {!has(x,y+1)&&<><rect x={X} y={Y+H} width={W} height={U} fill={shades[c]}/><path d={`M${X+9} ${Y+H+3}v${U-5}m9 0v${5-U}m10 0v${U-5}m9 0v${5-U}`} stroke="#0002" strokeWidth="2.500"/><path d={`M${X} ${Y+H+U}h${W}${has(x-1,y)&&!has(x-1,y+1)?'':`M${X} ${Y+H}v${U}`}${has(x+1,y)&&!has(x+1,y+1)?'':`M${X+W} ${Y+H}v${U}`}`} stroke={on?'#fff':'#4b3a3d'} strokeWidth={on?3.5:2}/></>}
  <rect x={X} y={Y} width={W+.5} height={H+.5} fill={colors[c]}/>
  <path d={`M${X+6} ${Y+5}h${W-12}`} stroke="#ffffff88" strokeWidth="4" strokeLinecap="round"/>
  {edge!=='M'&&<path d={edge} stroke={on?'#fff':'#4b3a3d'} strokeWidth={on?3.5:2} strokeLinecap="round"/>}
  </g>
 })}
 <Face x={fx*W+W/2} y={fy*H-U+H/2+1} s={1.05} sleepy={item===null&&!on}/>
 {cells.length>1&&<text x={ix*W+W/2} y={iy*H-U+H/2+8} fontSize="21" textAnchor="middle" fill="#45312e">{item===null?'📦':products[item][0]}</text>}
 </g>
}
export default function Loading({ship,g,now,busy,sail,release,back}){
 const d=deck(ship)
 const [load,set]=useState(()=>{
  const old=drafts()[ship.seed],blank=d.pieces.map((_,k)=>({k,r:0,x:null,y:null,item:null}))
  return Array.isArray(old)&&old.length===blank.length?old:blank
 })
 const [pick,choose]=useState(0),[over,hover]=useState(null),[note,tell]=useState(''),[buy,want]=useState(false)
 const drag=useRef(null),live=useRef({})
 useEffect(()=>{
  const old=drafts()
  save(key,JSON.stringify(Object.fromEntries([...g.ships.filter(s=>old[s.seed]).map(s=>[s.seed,old[s.seed]]),[ship.seed,load]])))
 },[load])
 const placed=load.filter(v=>v.x!==null),spot=taken(d,placed),use=needs(d,placed)
 const q=quote(ship,placed,now,g.green>0,g.power>0,g.wing,g.care),cur=pick===null?null:load[pick]
 const change=(k,v)=>{set(a=>a.map(p=>p.k===k?{...p,...v}:p));tell('')}
 function rotate(k=pick){
  if(k===null)return
  const v=load[k]
  if(v.x===null)return change(k,{r:(v.r+1)%4})
  const [p]=cover(d,v)
  for(let n=1;n<4;n++){
   const r=(v.r+n)%4,fit=snap(d,placed,k,r,p)
   if(fit&&cover(d,fit).join()!==cover(d,v).join())return change(k,fit)
  }
  tell('Không đủ chỗ để xoay thùng này.')
 }
 function put(p,k=pick){
  if(k===null||d.blocked.includes(p))return tell(k===null?'Chọn một thùng trước.':'Ô này có nắp hầm, không xếp được.')
  const fit=snap(d,placed,k,load[k].r,p)
  if(!fit)return tell('Thùng không vừa chỗ này. Thử xoay hoặc chọn ô khác.')
  change(k,fit)
  const next=load.find(v=>v.x===null&&v.k!==k)
  if(load[k].x===null)choose(next?next.k:k)
 }
 function tap(p){
  if(!spot.has(p))return put(p)
  const k=spot.get(p)
  if(k===pick)rotate(k);else{choose(k);tell('')}
 }
 live.current={put,rotate}
 useEffect(()=>{
  const at=e=>{const v=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.pt-deck [data-p]');return v?Number(v.dataset.p):null}
  const move=e=>{
   const v=drag.current
   if(!v)return
   if(!v.moved&&Math.hypot(e.clientX-v.x,e.clientY-v.y)>9)v.moved=true
   if(v.moved)hover(at(e))
  }
  const up=e=>{
   const v=drag.current
   drag.current=null
   if(!v?.moved)return
   const p=at(e)
   hover(null)
   if(p!==null)live.current.put(p,v.k)
  }
  const stop=()=>{drag.current=null;hover(null)}
  const key=e=>{if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey&&!e.target.closest?.('input,select,dialog')&&!document.querySelector('dialog[open]'))live.current.rotate()}
  window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',stop);window.addEventListener('keydown',key)
  return ()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',stop);window.removeEventListener('keydown',key)}
 },[])
 const grab=(k,e)=>{drag.current={k,x:e.clientX,y:e.clientY,moved:false};choose(k);tell('')}
 const ghost=over!==null&&cur?snap(d,placed,pick,cur.r,over):null
 const size=cur?d.pieces[pick].cells.length:0
 const spare=i=>g.bag[i]-(use[i]||0)+(cur?.x!==null&&cur?.item===i?size:0)
 // Món đã gán cho thùng còn trên bờ vẫn phải kiểm lại khi kho thay đổi.
 const short=Object.entries(use).find(([i,n])=>g.bag[i]<n)
 const goods=cur?[[-1,'📦 Hàng thuê'],...products.flatMap((p,i)=>spare(i)>=size||cur.item===i?[[i,p[0]+' '+p[1]+' · còn '+g.bag[i]+(liked(ship,i)?' ⭐':'')]]:[])]:[]
 const w=d.w*W,h=d.h*H,late=now>ship.due,order=ship.order,cost=ship.back.cost
 const full=g.away.length>=maxVoyages
 return <div className="pt-load">
 <div className="pt-head"><button onClick={back} aria-label="Quay lại bến">←</button>
 <div><b>{places[ship.place][1]} {classes[ship.cls][0]} đi {places[ship.place][0]}</b><small>{seas[ship.sea].join(' ')} · {ship.own?'Tàu nhà, miễn phí bến':'Phí bến '+q.fee+' xu'}</small></div>
 <strong className={late?'pt-late':''}>⏱ {late?'Trễ −25%':clock(ship.due-now)}</strong></div>
 <div className="pt-wish"><span>⭐ Giá cao: <b>{ship.wants.map(i=>products[i][0]+' '+products[i][1]).join(', ')}{fashion.includes(ship.place)&&', 👗 mọi quần áo'}</b></span>
 <span className={q.order?'pt-ok':''}>📜 Đơn lớn: {products[order.i][0]} {Math.min(use[order.i]||0,order.count)}/{order.count} → +{order.bonus} xu</span></div>
 <div className="pt-work">
 <div className="pt-sea">
 <svg className="pt-deck" viewBox={`-32 -62 ${w+64} ${h+132}`} role="group" aria-label="Boong tàu" onPointerLeave={()=>!drag.current&&hover(null)}>
 <g className="pt-ship" style={{transform:`rotate(${Math.max(-7,Math.min(7,q.tilt*14))}deg)`,transformOrigin:`${w/2}px ${h}px`}} strokeLinejoin="round">
 <path d={`M-24 -12Q-26 -20 -16 -20H${w+16}Q${w+26} -20 ${w+24} -12V${h+8}H-24Z`} fill="#fff3d2" stroke="#4b3a3d" strokeWidth="3"/>
 <g stroke="#4b3a3d" strokeWidth="2.5"><path d={`M${w/2-48} -52l9 -8H${w/2+57}l-9 8Z`} fill="#fff"/><rect x={w/2-48} y="-52" width="96" height="35" rx="3" fill="#fff8ea"/>{[0,1,2].map(i=><rect key={i} x={w/2-40+i*28} y="-45" width="22" height="13" rx="3" fill="#7fd4ee"/>)}</g>
 <rect x="-5" y="-5" width={w+10} height={h+10} rx="5" fill="#b98353" stroke="#7b5236" strokeWidth="3"/>
 {Array.from({length:d.w*d.h},(_,p)=>{
  const x=p%d.w*W,y=Math.floor(p/d.w)*H,no=d.blocked.includes(p)
  return <g key={p}><rect x={x+1.5} y={y+1.5} width={W-3} height={H-3} rx="5" fill={no?'#7f8b94':'#e4b57c'} stroke={no?'#566069':'#c99259'} strokeWidth="1.5"/>
  {no&&<><circle cx={x+W/2} cy={y+H/2} r="12" fill="#aab6be" stroke="#566069" strokeWidth="3"/><path d={`M${x+W/2-7} ${y+H/2}h14m-7 -7v14`} stroke="#566069" strokeWidth="3"/></>}</g>
 })}
 <path d={`M${w/2} 0V${h}`} stroke="#fff" strokeWidth="2.5" strokeDasharray="5 7" opacity=".8"/>
 {/* Vẽ từ hàng sau ra hàng trước; mỗi thùng xếp theo hàng dưới cùng của nó. */}
 {Array.from({length:d.h},(_,row)=>placed.map(v=>{
  const all=turn(d.pieces[v.k].cells,v.r).map(([a,b])=>[a+v.x,b+v.y])
  return Math.max(...all.map(c=>c[1]))===row?<Cargo key={v.k} cells={all} k={v.k} item={v.item} on={v.k===pick}/>:null
 }))}
 {ghost&&<Cargo cells={turn(d.pieces[pick].cells,ghost.r).map(([a,b])=>[a+ghost.x,b+ghost.y])} k={pick} item={cur.item} on ghost/>}
 {over!==null&&!ghost&&cur&&!spot.has(over)&&<rect x={over%d.w*W+2} y={Math.floor(over/d.w)*H+2} width={W-4} height={H-4} rx="5" fill="#e5433d88"/>}
 {Array.from({length:d.w*d.h},(_,p)=>{
  const up=spot.has(p),x=p%d.w,y=Math.floor(p/d.w)
  return <rect key={p} className="pt-cell" data-p={p} x={x*W} y={y*H-(up?U:0)} width={W} height={H} fill="transparent" role="button" tabIndex="0" aria-label={`Hàng ${y+1} cột ${x+1}`+(up?' · đã xếp':d.blocked.includes(p)?' · nắp hầm':'')}
   onPointerEnter={e=>e.pointerType==='mouse'&&hover(p)} onPointerDown={e=>{if(up&&e.button===0){drag.current={k:spot.get(p),x:e.clientX,y:e.clientY,moved:false}}}} onClick={()=>tap(p)} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();tap(p)}}}/>
 })}
 <path d={`M-28 ${h+6}H${w+28}Q${w+22} ${h+46} ${w-6} ${h+54}H6Q-22 ${h+46} -28 ${h+6}Z`} fill={colors[ship.own?5:[3,0,4][ship.cls]]} stroke="#4b3a3d" strokeWidth="3"/>
 <path d={`M-25 ${h+15}H${w+25}`} stroke="#fff" strokeWidth="5"/><Face x={w/2} y={h+32} s={1.5}/>
 </g></svg>
 <div className="pt-level" aria-label={q.balanced?'Tàu cân bằng':'Tàu nghiêng '+(q.tilt<0?'trái':'phải')}><i style={{left:50+Math.max(-1,Math.min(1,q.tilt*1.6))*46+'%'}}/><b>{!placed.length?'Xếp thùng lên boong':q.balanced?'⚖️ Cân bằng +15%':q.tilt<0?'Nghiêng trái':'Nghiêng phải'}</b></div>
 </div>
 <div className="pt-side">
 <div className="pt-tray" aria-label="Thùng trên bờ">{load.filter(v=>v.x===null).map(v=>{
  const c=turn(d.pieces[v.k].cells,v.r),a=Math.max(...c.map(p=>p[0]))+1,b=Math.max(...c.map(p=>p[1]))+1
  return <button key={v.k} aria-pressed={v.k===pick} aria-label={'Thùng '+(v.k+1)+', '+c.length+' ô'} onPointerDown={e=>grab(v.k,e)} onClick={()=>v.k===pick||choose(v.k)}><svg viewBox={`-3 ${-U-3} ${Math.max(3,a)*W+6} ${Math.max(2.4,b)*H+U+6}`} aria-hidden="true"><Cargo cells={c} k={v.k} item={v.item} on={v.k===pick}/></svg></button>
 })}{placed.length===load.length&&<b>🎉 Đã xếp hết thùng!</b>}</div>
 <p className="pt-note" role="status">{note||(short?'Kho thiếu '+products[short[0]][1].toLowerCase()+'. Đổi hàng trong thùng.':q.ready?q.full?'Kín boong +20%':'Đã xếp '+q.cells+'/'+q.space+' ô':'Cần xếp ít nhất '+Math.ceil(q.space/2)+' ô · đang có '+q.cells)}</p>
 <div className="pt-tools">
 <GameSelect ariaLabel="Hàng trong thùng" value={cur?cur.item??-1:-1} options={cur?goods:[[-1,'Chọn một thùng']]} onChange={v=>cur&&change(pick,{item:Number(v)<0?null:Number(v)})}/>
 <button onClick={()=>rotate()} disabled={!cur}>⟳ Xoay</button>
 <button onClick={()=>change(pick,{x:null,y:null})} disabled={!cur||cur.x===null}>Cất lên bờ</button>
 </div>
 <label className="pt-back"><input type="checkbox" checked={buy} onChange={e=>want(e.target.checked)}/><span>Chở về {ship.back.count} {products[ship.back.i][0]} {products[ship.back.i][1].toLowerCase()} · −{cost} xu</span></label>
 <div className="pt-go"><button onClick={release}>Cho tàu đi</button>
 <button className="primary" disabled={busy||full||!q.ready||!!short||buy&&q.pay<cost} onClick={()=>sail(placed,buy)}>{full?'Nhận tiền tàu đã về trước':'Xuất bến · +'+(q.pay-(buy&&q.pay>=cost?cost:0))+' xu'}</button></div>
 </div></div></div>
}
