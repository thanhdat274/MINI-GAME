import React,{useState} from 'react'
import GameSelect from '../../ui/GameSelect'
import {products} from './rules.mjs'
import {specials,shelfId} from './supply.mjs'
import {goods} from '../market/rules.mjs'

export default function Delivery({f,send}){
 const [chosen,pick]=useState(-1),[qty,change]=useState('1')
 const i=f.bag[chosen]?chosen:f.bag.findIndex(n=>n>0)
 const count=Number(qty),max=Math.min(f.bag[i]||0,100)
 const valid=Number.isInteger(count)&&count>0&&count<=max
 const dish=specials[i],last=f.delivery
 async function move(target){
  if(await send('transfer',i,{target,count}))change('1')
 }
 return <section className="fv-delivery">
 <b>Chuyển hàng miễn phí</b>
 <div className="fv-tools"><a href="/van-chuyen-hang-hoa?don=trai">🚚 Tự lái xe nhận thêm tiền cước ↗</a><a href="/quan-ly-nha-may-che-bien?tab=raw">🏭 Nhập nguyên liệu vào nhà máy ↗</a><a href="/quan-ly-cang-bien?tab=kho">⚓ Đưa ra cảng xuất khẩu ↗</a><a href="/xuong-may-hanh-phuc?tab=kho">🧵 Gửi len và màu nhuộm tới xưởng may ↗</a></div>
 {i>=0?<><div className="fv-tools">
 <GameSelect ariaLabel="Hàng cần chuyển" value={i} options={products.flatMap(([icon,name],k)=>f.bag[k]>0?[[k,icon+' '+name+' × '+f.bag[k]]]:[])} onChange={v=>{pick(v);change('1')}}/>
 <label>Số lượng <input type="number" min="1" max={max} value={qty} onChange={e=>change(e.target.value)}/></label>
 <button onClick={()=>change(String(max))}>Tối đa</button></div>
 <div className="fv-destinations">
 <button disabled={!valid||!dish} onClick={()=>move('bistro')}>🍽️ Gửi nhà hàng<small>{dish?dish[1]+' · '+dish[4]+' xu/suất':'Bếp không dùng len'}</small></button>
 <button disabled={!valid} onClick={()=>move('market')}>🛒 Gửi siêu thị<small>Giá gợi ý {goods[shelfId[i]][3]} xu/món</small></button>
 </div>
 <small>Trừ ngay trong kho trại. Tiền bán tự vào ví chung của chủ.</small></>:null}
 {last&&<small>Lần gần nhất · {last.count} {products[last.i][1]} → {last.target==='town'?'Thị trấn':last.target==='harbor'?'Kho cảng':last.target==='factory'?'Nhà máy':last.target==='tailor'?'Xưởng may':last.target==='market'?'Siêu thị':'Nhà hàng'}</small>}
 <div className="fv-tools"><a href="/nha-hang-hanh-phuc?tu=trai">Mở bếp nhà hàng ↗</a><a href="/quan-ly-sieu-thi?tu=trai">Mở kho siêu thị ↗</a></div>
 </section>
}
