export const shops=[
 ['Cơm nhà','🍚',0,'Áp chảo', ['Cơm trứng','Cơm gà','Cơm bò'],['🍚 Cơm','🥚 Trứng','🍗 Gà','🥩 Bò','🥒 Dưa leo']],
 ['Phở phố','🍜',120,'Chan nước dùng',['Phở bò','Phở gà','Phở nấm'],['🍜 Bánh phở','🥩 Bò','🍗 Gà','🍄 Nấm','🌿 Hành']],
 ['Bánh mì giòn','🥖',280,'Nướng bánh',['Bánh mì trứng','Bánh mì thịt','Bánh mì gà'],['🥖 Bánh mì','🥚 Trứng','🥓 Thịt','🍗 Gà','🥒 Dưa leo']],
 ['Trà sữa mây','🧋',480,'Ủ trà',['Trà sữa dâu','Trà sữa đào','Trà sữa matcha'],['🥛 Sữa','🍓 Dâu','🍑 Đào','🍵 Matcha','🧋 Trân châu']],
 ['Bếp than hồng','🍢',750,'Nướng xiên',['Bò nướng','Tôm nướng','Gà nướng'],['🫑 Ớt chuông','🥩 Bò','🍤 Tôm','🍗 Gà','🧅 Hành tây']]
]
// Nguyên liệu của ba món ở từng quán, lấy đúng thứ tự
const recipes=[
 [[0,1],[0,2,4],[0,3,1,4]],
 [[0,1,4],[0,2,4],[0,3]],
 [[0,1,4],[0,2,1,4],[0,3,4]],
 [[0,1,4],[0,2,4],[3,0,4]],
 [[1,0,4],[2,0],[3,4,0,3]]
]
// Tên, ghi chú, khoảng cách khách, thêm mục tiêu, hệ số chờ, hệ số xu
export const shifts=[
 ['Ca thường','Nhịp vừa',1,0,1,1],
 ['Giờ cao điểm','Đông khách, +30% xu',.68,3,.9,1.3],
 ['Ca thư giãn','Khách chờ lâu, 60% xu',1.15,-1,1.7,.6]
]
export const upgrades=[
 ['🔥 Bếp nhanh','Giảm 18% thời gian nấu mỗi cấp',80],
 ['🪑 Ghế êm','Khách chờ thêm 4 giây mỗi cấp',65],
 ['✨ Trang trí','Thêm 5 xu mỗi món mỗi cấp',100]
]
export const profile=()=>({coins:0,open:[0],levels:[0,0,0],best:[0,0,0,0,0],paid:[]})
export function buy(wallet,type,id){
 if(!Number.isInteger(id))return false
 const unlock=type==='shop'
 if(unlock?(!shops[id]||wallet.open.includes(id)):(!upgrades[id]||wallet.levels[id]>=3))return false
 const price=unlock?shops[id][2]:upgrades[id][2]*(wallet.levels[id]+1)
 if(wallet.coins<price)return false
 wallet.coins-=price
 if(unlock)wallet.open.push(id)
 else wallet.levels[id]++
 return true
}
export function reward(wallet,g,token){
 if(!g.end||wallet.paid.includes(token))return false
 wallet.coins+=g.cash
 wallet.best[g.shop]=Math.max(wallet.best[g.shop],g.cash)
 wallet.paid=[token,...wallet.paid.slice(0,49)]
 return true
}
export const recipe=(g,o)=>recipes[g.shop][o.dish]
export const busy=g=>g.orders.filter(o=>o?.stage==='cook').length
function arrive(g,index){
 const id=++g.serial,vip=id%6===0
 const patience=(27-g.shop*1.8+g.levels[1]*4-(vip?4:0))*shifts[g.shift][4]
 g.orders[index]={id,dish:(id+g.offset)%3,stage:'pick',step:0,until:g.time+patience,patience,rev:0,chef:null,vip,drink:id%3===0}
}
export function create(shop,levels,names,shift=0){
 const n=names.length
 const g={shop,shift,pans:[0,2,3,3,4][n],levels:[...levels],names,orders:Array(n===1?3:n+2).fill(null),serial:0,offset:Math.floor(Math.random()*3),
  time:0,next:4,served:0,lost:0,burnt:0,cash:0,combo:0,best:0,goal:6+2*(n-1)+shifts[shift][3],actions:names.map(()=>0),end:false}
 for(let i=0;i<=n;i++)arrive(g,i)
 return g
}
function close(g,o,stage,text){
 o.stage=stage;o.text=text;o.leave=g.time+2;o.rev++
}
export function advance(g,seconds){
 if(g.end)return
 g.time=Math.min(90,g.time+Math.max(0,seconds))
 for(const [i,o] of g.orders.entries()){
  if(!o)continue
  if(o.leave){
   if(g.time>=o.leave)g.orders[i]=null
   continue
  }
  if(g.time>=o.until){
   g.lost++;g.combo=0;close(g,o,'angry','Chờ lâu quá!')
  }else if(o.stage==='cook'&&g.time>=o.done+6){
   g.burnt++;g.combo=0;o.rev++;o.stage='burnt'
  }
 }
 if(g.time>=90){g.end=true;return}
 if(g.time>=g.next&&g.time<84){
  const i=g.orders.indexOf(null)
  if(i>=0){
   arrive(g,i)
   g.next=g.time+Math.max(1.45,5.6-g.shop*.35-g.time*.018)/Math.sqrt(g.names.length)*shifts[g.shift][2]
  }
 }
}
export function act(g,seat,cmd){
 const o=g.orders.find(o=>o?.id===cmd.id)
 if(g.end||!o||o.leave||o.rev!==cmd.rev||!g.names[seat])return 'Đơn đã thay đổi.'
 const {kind,value}=cmd
 if(kind==='pick'&&o.stage==='pick'){
  if(recipe(g,o)[o.step]!==value){
   o.until-=1.5;o.rev++;g.combo=0
   return 'Sai nguyên liệu! Khách bớt 1,5 giây chờ.'
  }
  if(++o.step===recipe(g,o).length){o.stage='prep';o.step=0}
 }else if(kind==='prep'&&o.stage==='prep'){
  if(++o.step===2)o.stage='stove'
 }else if(kind==='stove'&&o.stage==='stove'){
  if(busy(g)>=g.pans)return 'Bếp đã kín. Lấy món đang nấu ra trước.'
  o.stage='cook';o.started=g.time;o.done=g.time+(3+g.shop*.35)*(1-.18*g.levels[0])
 }else if(kind==='plate'&&o.stage==='cook'&&g.time>=o.done){
  o.stage='plate'
 }else if(kind==='redo'&&o.stage==='burnt'){
  o.stage='pick';o.step=0
 }else if(kind==='pour'&&o.stage==='plate'&&o.drink){
  o.drink=false;o.poured=true
 }else if(kind==='serve'&&o.stage==='plate'&&!o.drink){
  g.served++;g.combo++;g.best=Math.max(g.best,g.combo)
  const tip=Math.ceil(10*(o.until-g.time)/o.patience)
  const base=18+(recipe(g,o).length-3)*5+g.shop*6+5*g.levels[2]+(o.poured?8:0)+tip+Math.min(5,g.combo-1)*2
  const amount=Math.round(base*(o.vip?2:1)*shifts[g.shift][5])
  g.cash+=amount;close(g,o,'happy','+'+amount+' xu')
 }else return 'Chưa thể thực hiện thao tác này.'
 o.rev++;o.chef=seat;g.actions[seat]++
 return ''
}
