// Lấy hàng và cất hàng chung cho cả chuỗi: nhiệm vụ và giao thương cùng dùng. Chỉ máy chủ dùng tệp này.
import {formulas} from '../factory/rules.mjs'
import {isClothes,isGreen} from '../tailor/clothes.mjs'
import * as tailor from '../tailor/rules.mjs'
import * as recycle from '../recycle/rules.mjs'
import * as port from '../port/rules.mjs'

const stores=['farm','factory','tailor','recycle','port']
export const held=(s,i)=>stores.reduce((a,k)=>a+(s[k]?.bag?.[i]||0),0)
export function take(s,i,n){
 if(held(s,i)<n)throw Error('Kho không đủ hàng.')
 for(const key of stores){
  const bag=s[key]?.bag,m=Math.min(n,bag?.[i]||0)
  if(m){bag[i]-=m;n-=m}
 }
}
const made=new Set(formulas.map(r=>r.out))
// Cất vào nơi hợp món. Trả về false khi chưa mở cơ sở hoặc kho đã đầy.
export function put(s,i,n){
 const shop=s.tailor,quay=s.port,yard=s.recycle,dock=()=>quay&&port.held(quay)+n<=port.room(quay)?quay:null
 const to=isClothes(i)
  ?shop&&tailor.held(shop)+shop.lines.reduce((a,v)=>a+v.count,0)+n<=tailor.room(shop)?shop:dock()
  :isGreen(i)?yard&&recycle.held(yard)+recycle.busy(yard)+n<=recycle.room(yard)?yard:dock()
  :s.farm||(made.has(i)?s.factory:null)
 if(!to)return false
 to.bag[i]=(to.bag[i]||0)+n
 return true
}
