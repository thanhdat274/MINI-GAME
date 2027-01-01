import {wares,isClothes,isGreen,usable,firstWare,firstGreen} from '../tailor/clothes.mjs'
import {rawIds} from '../factory/rules.mjs'
import {specials} from '../farm/supply.mjs'
import {routes,accepts} from '../freight/rules.mjs'

// Nơi cất hàng: tên, biểu tượng. `raw` là kho nguyên liệu của nhà máy, hàng trong đó chỉ dùng để chế biến.
export const stores={
 farm:['Kho trại','🌾'],factory:['Nhà máy','🏭'],port:['Kho cảng','⚓'],tailor:['Tủ đồ may','🧵'],recycle:['Kho tái chế','♻️'],
 market:['Siêu thị','🛒'],bistro:['Nhà hàng','🍜'],raw:['Nguyên liệu nhà máy','⚙️']
}
export const targets={market:['Siêu thị','🛒'],bistro:['Nhà hàng','🍜'],town:['Thị trấn','🏡'],factory:['Nhà máy','🏭'],port:['Kho cảng','⚓'],tailor:['Xưởng may','🧵']}
const ware=i=>Number.isInteger(i)&&i>=0&&i<wares.length
// Đường chuyển ngay giữa hai kho. Mỗi đường gọi đúng thao tác đã có của trò nhận hoặc gửi.
const links={
 farm:{
  market:()=>true,bistro:i=>!!specials[i],factory:i=>rawIds.includes(i),port:()=>true,tailor:usable
 },
 factory:{port:()=>true,tailor:usable},
 port:{market:()=>true,bistro:i=>!!specials[i],town:i=>i!==9,factory:i=>rawIds.includes(i),tailor:usable},
 tailor:{market:()=>true,port:()=>true,town:()=>true},
 recycle:{market:()=>true,port:()=>true,town:()=>true}
}
export const canMove=(from,to,i)=>ware(i)&&Object.hasOwn(links,from)&&Object.hasOwn(links[from],to)&&!!links[from][to](i)
export const canSell=(from,i)=>from==='farm'&&ware(i)||from==='tailor'&&isClothes(i)||from==='recycle'&&isGreen(i)
// Yêu cầu gửi máy chủ cho một lần chuyển: [đường dẫn, dữ liệu]. `revs` là số phiên bản của từng trò.
export function moveCall(from,to,i,count,revs){
 if(!canMove(from,to,i))throw Error('Không có tuyến này.')
 const rev=key=>revs[key]||0
 if(from==='port')return ['port/transfer',{rev:rev('port'),target:to,i,count}]
 if(from==='tailor'||from==='recycle')return [from+'/send',{rev:rev(from),target:to,i,count}]
 if(to==='port')return ['port/import',{rev:rev('port'),source:from,i,count}]
 if(to==='tailor')return ['tailor/import',{rev:rev('tailor'),source:from,i,count}]
 if(to==='factory')return ['factory/import',{rev:rev('factory'),i,count}]
 return ['farm/transfer',{rev:rev('farm'),i,seed:{target:to,count}}]
}
// Nông trại chỉ bán hết một món mỗi lần; xưởng may và nhà máy tái chế bán theo số lượng.
export const sellCall=(from,i,count,revs)=>from==='farm'?['farm/sell',{rev:revs.farm||0,i}]:from==='recycle'?['recycle/sell',{rev:revs.recycle||0,k:i-firstGreen,count}]:['tailor/sell',{rev:revs.tailor||0,i:i-firstWare,count}]
const depot={port:'harbor'}
export const canTruck=(from,to,i)=>ware(i)&&!!routes[depot[from]||from]?.includes(depot[to]||to)&&accepts(depot[to]||to,i)
export const truckLink=(from,to,i)=>'/van-chuyen-hang-hoa?don='+(from==='farm'?'trai':depot[from]||from)+'&to='+(depot[to]||to)+'&item='+i
export const waysOut=(from,i)=>Object.keys(targets).filter(to=>to!==from&&(canMove(from,to,i)||canTruck(from,to,i)))
