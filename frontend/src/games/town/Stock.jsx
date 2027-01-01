import React,{useState} from 'react'
import {wares} from '../tailor/clothes.mjs'
import {askUser} from '../../ask'
import {stores,targets,canMove,canSell,canTruck,moveCall,sellCall,truckLink,waysOut} from './logistics.mjs'
import {businesses} from './rules.mjs'
import Views from './Views'

const size=6
const verbs={market:'Giao siêu thị',bistro:'Giao nhà hàng',town:'Giao thị trấn',factory:'Chuyển nhà máy',tailor:'Chuyển xưởng may',port:'Xuất khẩu qua cảng'}
const marks={out:['🚫','Hết hàng'],full:['📦','Kho đầy'],need:['⚠️','Đang thiếu']}
export default function Stock({g,m,chain,ship}){
 const [where,filter]=useState(''),[page,turn]=useState(0),[open,pick]=useState(null)
 const list=chain.stock.filter(v=>!where||v.at[where]),pages=Math.max(1,Math.ceil(list.length/size)),at=Math.min(page,pages-1)
 const item=open&&chain.stock.find(v=>v.id===open.id)
 const from=item&&(item.at[open.from]?open.from:Object.keys(item.at)[0]),have=item?.at[from]||0,count=Math.max(1,Math.min(have,open?.count||1))
 const todo=chain.warnings.length+chain.tips.length
 function view(v){pick({id:v.id,from:where||Object.keys(v.at).find(k=>waysOut(k,v.id).length)||Object.keys(v.at)[0],count:1})}
 const go=(a,to,i,n)=>ship(moveCall(a,to,i,n,chain.revs),'Đã chuyển '+n+' '+wares[i][1].toLowerCase()+' tới '+targets[to][0].toLowerCase()+'.')
 async function sell(){
  const n=from==='farm'?have:count
  if(!await askUser('Bán '+n+' '+item.name.toLowerCase()+' lấy '+(n*item.sell[from]).toLocaleString('vi')+' xu?'))return
  ship(sellCall(from,item.id,n,chain.revs),'Đã bán '+n+' '+item.name.toLowerCase()+'.')
 }
 const ways=item?waysOut(from,item.id):[]
 return <Views label="Mục kho chung" names={['Hàng hóa · '+chain.stock.length,'Cần xử lý · '+todo]}>
 {item?<div className="tw-item">
  <div className="tw-row"><b>{item.icon} {item.name} · {item.total} món</b><button onClick={()=>pick(null)}>← Danh sách</button></div>
  <div className="tw-chips" role="group" aria-label="Lấy hàng từ">{Object.entries(item.at).map(([k,n])=><button key={k} aria-pressed={k===from} onClick={()=>pick({id:item.id,from:k,count:1})}>{stores[k][1]} {stores[k][0]} · {n}</button>)}</div>
  {ways.length>0||canSell(from,item.id)?<>
  <div className="tw-row tw-count"><button aria-label="Bớt 1" disabled={count<2} onClick={()=>pick({...open,from,count:count-1})}>−</button><b aria-live="polite">{count} món</b>
  <button aria-label="Thêm 1" disabled={count>=have} onClick={()=>pick({...open,from,count:count+1})}>+</button><button onClick={()=>pick({...open,from,count:have})}>Tất cả</button></div>
  <div className="tw-ways">{ways.map(to=>canMove(from,to,item.id)?<button key={to} onClick={()=>go(from,to,item.id,count)}>{targets[to][1]} {verbs[to]}</button>
   :<a key={to} href={truckLink(from,to,item.id)}>🚚 {verbs[to]} ↗</a>)}
  {canSell(from,item.id)&&<button onClick={sell}>🪙 Bán {from==='farm'?'hết '+have:count} · {((from==='farm'?have:count)*item.sell[from]).toLocaleString('vi')} xu</button>}</div>
  {ways.some(to=>!canMove(from,to,item.id))&&<small>Nút có 🚚 mở trò Vận tải để bạn vạch đường giao.</small>}
  </>:<><small>{from==='raw'?'Nguyên liệu này chỉ dùng để chế biến.':from==='market'?'Hàng ở siêu thị được bán cho khách tại quầy.':'Hàng ở đây được dùng tại chỗ.'}</small>
  <a href={'/'+businesses[from==='raw'?'factory':from][1]}>Mở {stores[from][0].toLowerCase()} ↗</a></>}
 </div>:<div className="tw-item">
  <div className="tw-row"><select aria-label="Lọc theo nơi cất" value={where} onChange={e=>{filter(e.target.value);turn(0)}}><option value="">Mọi kho</option>{Object.entries(stores).map(([k,[name,icon]])=><option key={k} value={k}>{icon} {name}</option>)}</select>
  <span>Trị giá <b>{chain.value.toLocaleString('vi')} xu</b></span></div>
  <ul className="tw-list">{list.slice(at*size,at*size+size).map(v=><li key={v.id}><button onClick={()=>view(v)} aria-label={v.name+', '+v.total+' món'}><b>{v.icon} {v.name}</b><span>{Object.entries(v.at).map(([k,n])=><i key={k} title={stores[k][0]}>{stores[k][1]} {n}</i>)}</span><strong>{v.total}</strong></button></li>)}</ul>
  {!list.length&&<p>Kho này đang trống. Thu hoạch ở nông trại để có hàng đầu tiên.</p>}
  {pages>1&&<div className="tw-row tw-count"><button aria-label="Trang trước" disabled={!at} onClick={()=>turn(at-1)}>◀</button><b>Trang {at+1}/{pages}</b><button aria-label="Trang sau" disabled={at===pages-1} onClick={()=>turn(at+1)}>▶</button></div>}
 </div>}
 <div className="tw-item">
  <div className="tw-row tw-need"><span>🌾 Lương thực <b>{g.food}</b><small>Dân dùng {m.food}/phút</small></span><span>🥫 Hàng chế biến <b>{g.goods}</b><small>Dân dùng {m.goods}/phút</small></span></div>
  {chain.warnings.length>0&&<ul className="tw-warn">{chain.warnings.slice(0,4).map(([k,text])=><li key={text}><span title={marks[k][1]}>{marks[k][0]}</span> {text}</li>)}</ul>}
  {chain.tips.length>0&&<b>Ai đang cần hàng?</b>}
  <ul className="tw-tips">{chain.tips.slice(0,4).map(t=><li key={t.from+t.to+t.i}><span><b>{wares[t.i][0]} {t.count} {wares[t.i][1].toLowerCase()}</b><small>{t.why} · {stores[t.from][0]} → {targets[t.to][0]}</small></span>
  {canMove(t.from,t.to,t.i)?<button onClick={()=>go(t.from,t.to,t.i,t.count)}>Chuyển</button>:<a href={truckLink(t.from,t.to,t.i)}>Gọi xe ↗</a>}</li>)}</ul>
  {!todo&&<p>Mọi cơ sở đều đủ hàng.</p>}
 </div>
 </Views>
}
