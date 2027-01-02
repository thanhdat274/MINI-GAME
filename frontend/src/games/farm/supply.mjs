import {products} from './rules.mjs'
import {wares,firstWare} from '../tailor/clothes.mjs'

// Mã kho trại → mã quầy hiện có. Các món khác chỉ nhập được từ trại.
const shared={14:0,7:1,18:2,6:3,0:4,21:5,19:6}
export const farmGoods=[]
export const shelfId=wares.map(([icon,name,base],i)=>{
 if(shared[i]!==undefined)return shared[i]
 const price=i>=firstWare?Math.ceil(base*1.2):Math.min(65,Math.max(7,Math.ceil(Math.sqrt(base)*3)))
 return 12+farmGoods.push([icon,name,0,price])-1
})
// Mỗi suất dùng một sản phẩm của trại. Gia vị và nguyên liệu nền do bếp cung cấp.
const menu=[
 ['🥣','Súp cà rốt'],['🌽','Bắp nướng'],['🍝','Mì sốt cà chua'],['🍓','Kem dâu'],
 ['🍲','Súp bí đỏ'],['🍉','Đá bào dưa hấu'],['🍳','Trứng ốp la'],['🍮','Bánh flan'],
 ['🍄','Cơm nấm truffle'],null,['🥞','Bánh lúa mì'],['🥤','Nước mía'],
 ['🍯','Bánh mật ong'],['🍣','Cá áp chảo'],['🥧','Bánh táo'],['🍊','Cam vắt'],
 ['🥟','Bánh bao'],['🍬','Kẹo đường'],['🥪','Bánh mì kẹp'],['🧀','Phô mai nướng'],
 ['🍔','Burger đặc biệt'],['🍹','Cocktail trái cây']
]
export const specials=menu.map((v,i)=>v&&[...v,0,1,45+Math.ceil(Math.sqrt(products[i][2])*6)])
export function receive(g,target,i,count,source='farm'){
 if(!Number.isInteger(i)||!wares[i]||!Number.isInteger(count)||count<1||count>100)throw Error('Chọn từ 1 đến 100 sản phẩm.')
 if(target==='bistro'){
  if(!specials[i])throw Error('Bếp không dùng nguyên liệu này.')
  g.lastSupply={source,i,count}
  g.pantry??={}
  g.pantry[i]=(g.pantry[i]||0)+count
 }else if(target==='market'){
  const k=shelfId[i],v=g.inventory[k]
  if(!v||v.back+count>100)throw Error('Kho siêu thị chỉ chứa 100 món mỗi loại. Hãy xếp hàng lên kệ trước.')
  v.back+=count
  const field=source==='factory'?'fromFactory':source==='port'||source==='harbor'?'fromPort':source==='tailor'?'fromTailor':source==='recycle'?'fromRecycle':'fromFarm'
  v[field]=(v[field]||0)+count
 }else throw Error('Nơi nhận không hợp lệ.')
 g.rev++
}
