// Chữ, số liệu và cách tính của giao thương giữa người chơi. Trình duyệt và máy chủ cùng dùng.
import {wares} from '../tailor/clothes.mjs'
import {day} from '../farm/rules.mjs'
import {stats,gifts} from './rules.mjs'

export const week=now=>Math.floor(day(now)/7)
export const weekEnds=now=>((week(now)+1)*7*24-7)*3600000
// Đủ dân mới được buôn bán, để không ai lập thật nhiều tài khoản mới rồi dồn hàng về một chỗ.
export const minPop=15,maxPosts=6,maxCount=50,hold=48*3600000,fee=.05,giftCap=300,askCap=20
export const lowest=i=>Math.ceil(wares[i][2]/2)
export const highest=i=>wares[i][2]*2
// Người bán nhận tiền sau phí chợ.
export const payout=cost=>cost-Math.ceil(cost*fee)
export const notes=['Chúc bạn buôn may bán đắt!','Tặng bạn chút quà nhỏ.','Cảm ơn bạn đã giúp đỡ!','Cố lên, sắp xong rồi!','Mời bạn nếm thử nhé!']
export const coopNames=[['🌾','Lúa Vàng'],['🌻','Hoa Nắng'],['🐝','Ong Chăm'],['⚓','Biển Xanh'],['🍓','Dâu Ngọt'],['🌈','Cầu Vồng'],['🐘','Voi Con'],['⭐','Sao Mai'],['🍀','Cỏ May'],['🚀','Tên Lửa'],['🐳','Cá Voi'],['🏔️','Núi Cao']]
export const coopCost=300,coopSize=12,shipsPerWeek=2,shipBonus=.6

// Tàu chung: mỗi loại một món, chỉ chọn món người mới cũng làm được. Cùng nhóm, cùng chuyến thì luôn ra một kết quả.
const pools=[[1,2,3,10],[6,7,12,13],[16,18,19,21],[22,23,24]]
function seeded(n){let t=n>>>0;return()=>{t=(t+0x6d2b79f5)>>>0;let r=Math.imul(t^t>>>15,1|t);r=r+Math.imul(r^r>>>7,61|r)^r;return((r^r>>>14)>>>0)/4294967296}}
export function newShip(id,wk,trip,size,wins){
 const random=seeded(id*7919+wk*31+trip),worth=300*Math.max(1,size)*(1+.25*Math.min(8,wins))/pools.length
 const items=pools.map(list=>{const i=list[Math.floor(random()*list.length)];return [i,Math.max(2,Math.min(300,Math.round(worth/wares[i][2])))]})
 return {week:wk,trip,items,have:items.map(()=>0),given:{}}
}
export const loaded=ship=>ship.items.every(([,n],k)=>ship.have[k]>=n)

// Điểm thi đua: nửa đẹp, nửa giàu. Tim của người chơi khác cộng riêng, tối đa 50 điểm.
export function score(g,money){
 const m=stats(g),homes=Object.values(g.lv||{}).reduce((a,b)=>a+b,0),extra=Object.values(g.land).filter(b=>gifts[b]).length
 return {beauty:m.happy*2+g.pop*2+m.charm*5+homes*5+extra*20,wealth:Math.min(200,Math.floor(Math.sqrt(Math.max(0,money))))}
}
export const heartPoints=5,maxHearts=10,heartsPerWeek=3
export const prize=(place,total)=>total>=3&&[500,300,200][place-1]||50
