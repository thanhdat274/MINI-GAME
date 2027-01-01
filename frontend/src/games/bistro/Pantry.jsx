import React,{useState} from 'react'
import GameSelect from '../../ui/GameSelect'
import {products} from '../farm/rules.mjs'
import {specials} from '../farm/supply.mjs'
import {regularCount} from './rules.mjs'

export default function Pantry({f,request}){
 const [chosen,pick]=useState(-1)
 const ids=products.flatMap((_,i)=>f.pantry?.[i]>0?[i]:[])
 const i=ids.includes(chosen)?chosen:ids[0],dish=specials[i]
 const orders=f.orders.filter(o=>o.dish>=regularCount&&o.stage!=='dirty')
 const next=orders[0]?.dish-regularCount
 return <>
 {f.lastSupply&&<small>Vừa nhận từ {f.lastSupply.source==='factory'?'nhà máy':['port','harbor'].includes(f.lastSupply.source)?'cảng':'trại'} · {products[f.lastSupply.i][1]} × {f.lastSupply.count}</small>}
 {dish?<><GameSelect className="bs-ingredients" ariaLabel="Nguyên liệu từ trại" value={i} options={ids.map(k=>[k,products[k][0]+' '+products[k][1]+' × '+f.pantry[k]])} onChange={pick}/>
 <button onClick={()=>request('cookfarm',{i})}>Nấu {dish[1]} · {dish[4]} xu<small>Dùng 1 {products[i][1]} cho khách tiếp theo</small></button></>:<small>Gửi nguyên liệu từ trại hoặc thành phẩm từ nhà máy.</small>}
 <small>Chờ khách · {f.specials?.length||0} suất{orders.length>0?' · Đang phục vụ '+specials[next][1]:''}</small>
 <small>Đã bán {f.farmSold||0} suất · {f.farmRevenue||0} xu gồm tiền boa</small>
 <div className="bs-row"><a href="/nong-trai-vui-ve?tu=kho">Về kho nông trại ↗</a><a href="/van-chuyen-hang-hoa?don=trai">🚚 Chở hàng ↗</a><a href="/quan-ly-nha-may-che-bien?tab=out">🏭 Nhà máy ↗</a><a href="/quan-ly-cang-bien?tab=kho">⚓ Kho cảng ↗</a><a href="/xuong-may-hanh-phuc?tab=chuoi">🧵 May đồng phục ↗</a></div>
 </>
}
