import {greet} from '../airport/visit.mjs'
import {rawIds} from '../factory/rules.mjs'
import {wares as products,isClothes,usable} from '../tailor/clothes.mjs'
import {specials} from '../farm/supply.mjs'

export const stops={town:0,factory:10,bistro:4,port:9,harbor:9,market:14,tailor:2}
export const labels={town:'Thị trấn',factory:'Nhà máy',bistro:'Nhà hàng',port:'Bến cảng',harbor:'Kho cảng',market:'Siêu thị',tailor:'Xưởng may'}
export const start=5
// Nơi gửi → các nơi nhận được phép.
export const routes={
 farm:['bistro','market','town','factory','harbor','tailor'],
 factory:['bistro','market','town','harbor','tailor'],
 harbor:['bistro','market','town','factory','tailor'],
 tailor:['market','town','harbor'],
 recycle:['market','town','harbor']
}
export const accepts=(target,i)=>target==='bistro'?!!specials[i]:target==='town'?i!==9:target==='factory'?rawIds.includes(i):target==='tailor'?usable(i):true
export const roads=Array.from({length:15},(_,i)=>i).flatMap(i=>[
 ...(i%5<4?[[i,i+1]]:[]),...(i<10?[[i,i+5]]:[])
])
export const fresh=()=>({coins:0,rev:0,engine:0,box:0,done:0,earned:0,history:[],job:null})
export const capacity=g=>[3,6,10,16][g.box]
export const cost=lv=>[90,210,450][lv]
export const contracts=['📦 Bưu kiện','🧸 Đồ chơi','💐 Hoa tươi','📚 Sách mới']
export const regions=['🌾 Đồng bằng','⛰️ Đèo dốc','🏮 Phố cổ']
export const regionOf=done=>done%regions.length
export const isExpress=done=>done%3===2
export function layout(done){
 // Hạn chế một nút trong lõi, giữ các đường bao luôn thông. Nút 2 là Xưởng may nên không chặn.
 const blocked=[7,3,11,6,8,12,1,13,7][done%9]
 const pool=[1,2,3,6,7,8,11,12,13].filter(i=>i!==blocked)
 const a=done*3%8
 return {blocked,stars:[pool[a],pool[(a+5)%8]],slow:pool[(a+2)%8],region:regionOf(done),express:isExpress(done)}
}
export function adjacent(a,b){
 return Number.isInteger(b)&&b>=0&&b<15&&Math.abs(a%5-b%5)+Math.abs(Math.floor(a/5)-Math.floor(b/5))===1
}
function check(ok,msg){if(!ok)throw Error(msg)}
export function quote(g,path,count,now=0){
 const {slow,stars,region,express}=layout(g.done)
 const step=2000-300*g.engine
 const green=g.green>0,power=g.power>0,times=path.map(i=>step*(i===slow?2:1)*(green?.7:1)*(power?.8:1)*(1-.04*(g.wing||0))*(now&&g.care>now?.88:1))
 times[0]=0
 const duration=times.reduce((a,b)=>a+b,0)
 const starVal=region===1?12:8
 const bonus=stars.filter(i=>path.includes(i)).length*starVal
 const base=12+count*4+bonus+Math.max(0,16-Math.ceil(duration/1000))
 const uniform=g.uniform>0
 const reward=Math.round(base*(express?1.5:1)*(uniform?1.25:1))
 return {uniform,green,power,times,duration,bonus,reward,region,express,starVal}
}
export function dispatch(g,{target,i,count,path,source='farm'},bag,now){
 check(Object.hasOwn(routes,source)&&(target==='port'||routes[source].includes(target)),'Tuyến không hợp lệ.')
 check(target!=='town'||i!==9,'Thị trấn chỉ nhận thực phẩm.')
 check(target!=='factory'||rawIds.includes(i),'Nhà máy không dùng nguyên liệu này.')
 check(!g.job&&Object.hasOwn(stops,target),'Chọn điểm giao hợp lệ.')
 check(Array.isArray(path)&&path.length<=15&&path[0]===start&&path.at(-1)===stops[target],'Hãy nối đường tới điểm giao.')
 const {blocked}=layout(g.done)
 check(!path.includes(blocked)&&new Set(path).size===path.length&&path.every((p,k)=>!k||adjacent(path[k-1],p)),'Đường đi bị chặn hoặc không liền mạch.')
 const hired=target==='port'
 if(hired){i=null;count=1}
 else{
  check(Number.isInteger(i)&&products[i]&&Number.isInteger(count)&&count>0&&count<=capacity(g)&&bag?.[i]>=count,'Không đủ hàng hoặc xe quá tải.')
  check(accepts(target,i),labels[target]+' không nhận món này.')
  bag[i]-=count
 }
 const info=quote(g,path,count,now)
 const cargo=hired?contracts[g.done%contracts.length]:products[i].slice(0,2).join(' ')
 g.job={source,target,i,count,path,cargo,...info,at:now,until:now+info.duration}
}
export function finish(g,now){
 const j=g.job
 check(j&&j.until<=now,'Xe chưa đến nơi.')
 const got=j.reward+greet(g,'freight')
 g.coins+=got;g.earned+=got;g.done++
 if(j.uniform)g.uniform=Math.max(0,g.uniform-1)
 if(j.green)g.green=Math.max(0,g.green-1)
 if(j.power)g.power=Math.max(0,g.power-1)
 g.history.unshift({source:j.source,cargo:j.cargo,target:j.target,count:j.count,reward:got})
 g.history=g.history.slice(0,6);g.job=null
}
export function improve(g,key){
 check(!g.job&&['engine','box'].includes(key)&&g[key]<3,'Chưa thể nâng cấp.')
 const amount=cost(g[key])
 check(g.coins>=amount,'Ví chung chưa đủ xu.')
 g.coins-=amount;g[key]++
}
