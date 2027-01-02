// Ca làm của nhân viên. Mọi việc đều đi qua luật sẵn có của từng trò nên không ai làm tắt được. Chỉ máy chủ dùng tệp này.
import * as farm from '../farm/rules.mjs'
import * as factory from '../factory/rules.mjs'
import * as freight from '../freight/rules.mjs'
import * as bistro from '../bistro/rules.mjs'
import * as market from '../market/rules.mjs'
import * as port from '../port/rules.mjs'
import * as tailor from '../tailor/rules.mjs'
import * as recycle from '../recycle/rules.mjs'
import * as energy from '../energy/rules.mjs'
import * as build from '../build/rules.mjs'
import * as garage from '../garage/rules.mjs'
import * as airport from '../airport/rules.mjs'
import * as furniture from '../furniture/rules.mjs'
import * as town from './rules.mjs'
import {specials} from '../farm/supply.mjs'
import {crew,pace,prices,keeps,shift,maxAway,working} from './crew.mjs'

const purse={farm:'coins',factory:'coins',freight:'coins',bistro:'cash',market:'money',port:'coins',tailor:'coins',recycle:'coins',energy:'coins',build:'coins',garage:'coins',airport:'coins',furniture:'coins',town:'coins'}
const order=Object.keys(crew)
const ids=n=>Array.from({length:n},(_,i)=>i)
const least=(list,by)=>list.reduce((a,b)=>a===undefined||by(b)<by(a)?b:a,undefined)
// Mỗi việc trả về tên việc đã làm, hoặc không trả gì khi chưa có việc.
const duties={
 farm:({s:{farm:f},c,t,cash})=>{
  const play=(op,i,seed)=>farm.play(f,op,i,seed,t,true),due=v=>v>0&&v<=t
  const sow=()=>{
   const can=ids(farm.crops.length).filter(i=>farm.level(f)>=farm.crops[i][5]&&farm.crops[i][2]<=cash())
   return can.includes(c.crop)?c.crop:least(can,i=>f.bag[farm.cropId(i)]+f.plots.filter(p=>p?.seed===i).length)
  }
  return [[
   ()=>{const i=f.plots.findIndex(p=>p&&p.ready<=t);if(i>=0){play('harvest',i);return 'Thu hoạch'}},
   ()=>{const i=f.pens.findIndex(p=>due(p?.ready));if(i>=0){play('collect',i);return 'Thu hoạch'}},
   ()=>{const i=f.trees.findIndex(due);if(i>=0){play('tree',i);return 'Thu hoạch'}},
   ()=>{const i=Object.keys(f.jobs).find(k=>due(f.jobs[k].ready));if(i){play('take',Number(i));return 'Cất hàng'}},
   ()=>{const i=Object.keys(f.trips).find(k=>due(f.trips[k].ready));if(i){play('ship',Number(i));return 'Nhận tiền xe'}}
  ],[
   ()=>{const i=f.plots.findIndex(p=>!p),seed=i>=0?sow():undefined;if(seed!==undefined){play('plant',i,seed);return 'Gieo hạt'}},
   ()=>{const i=f.pens.findIndex((p,k)=>p?.ready===0&&farm.feed(f,k)<=cash());if(i>=0){play('feed',i);return 'Cho ăn'}}
  ],[
   ()=>{const i=f.orders?.day===farm.day(t)?f.orders.list.findIndex(o=>!o.done&&f.bag[o.i]>=o.n):-1;if(i>=0){play('order',i);return 'Giao đơn'}},
   ()=>{const i=f.plots.findIndex(p=>p&&!p.wet&&p.ready-t>shift);if(i>=0){play('water',i);return 'Tưới cây'}},
   ()=>{
    const i=least(ids(farm.recipes.length).filter(k=>{const [b,,,parts]=farm.recipes[k];return f.built[b]&&!f.jobs[b]&&parts.every(([p,n])=>f.bag[p]>=n+2)}),k=>f.bag[farm.recipes[k][1]])
    if(i!==undefined){play('make',i);return 'Chạy xưởng'}
   }
  ]]
 },
 factory:({s:{factory:g,farm:f,port:quay},t})=>{
  factory.advance(g,t)
  return [[
   ()=>{
    const ready=r=>g.lines[r.line].queue.length<factory.slots(g.lines[r.line].lv)&&r.parts.every(([i,n])=>factory.stock(g,i)[i]>=n)
    const k=least(ids(factory.formulas.length).filter(k=>ready(factory.formulas[k])),k=>g.bag[factory.formulas[k].out]+g.lines[factory.formulas[k].line].queue.length)
    if(k!==undefined){factory.act(g,{op:'produce',i:factory.formulas[k].line,recipe:k,count:1},t);return 'Xếp mẻ'}
   }
  ],[
   // Chừa lại 3 món ở trại để chủ còn dùng.
   ()=>{const i=f&&factory.rawIds.find(i=>g.raw[i]<4&&f.bag[i]>3);if(i!==undefined&&i!==null){factory.act(g,{op:'import',i,count:Math.min(6,f.bag[i]-3)},t,f.bag);return 'Lấy nguyên liệu'}}
  ],[
   ()=>{
    const i=quay?g.bag.findIndex(n=>n>10):-1
    if(i<0)return
    const n=Math.min(5,g.bag[i]-10)
    if(port.held(quay)+n>port.room(quay)*.8)return
    port.receive(quay,i,n);g.bag[i]-=n;g.shipped+=n
    return 'Gửi ra cảng'
   }
  ]]
 },
 freight:({s:{freight:g,farm:f,factory:mill,town:city},t,lv})=>{
  const go=(d,bag)=>{freight.dispatch(g,{...d,path:road(g,d.target,d.count,lv>2)},bag,t)}
  return [[
   ()=>{
    const j=g.job
    // Chuyến do chủ tự chở tới nơi khác thì để chủ nhận.
    if(!j||j.until>t||!['port','town'].includes(j.target))return
    const from=j.source==='factory'?mill:j.source==='farm'?f:null
    if(j.target==='town'&&!from)return
    freight.finish(g,t)
    if(from&&j.target==='town'){
     from.delivery={target:j.target,i:j.i,count:j.count,at:t}
     if(from===mill)mill.shipped+=j.count
     town.deliver(city,j.source,j.i,j.count)
    }
    return 'Hoàn thành chuyến'
   },
   ()=>{
    if(g.job)return
    // Việc của thị trấn đi trước hàng thuê.
    const need=town.stats(city),max=freight.capacity(g)
    if(lv>1)for(const [source,from,low,ok] of [['farm',f,city.food<need.food*60,i=>i<16&&i!==9],['factory',mill,city.goods<need.goods*60,i=>i>=16]]){
     if(!from||!low)continue
     const i=least(ids(from.bag.length).filter(i=>ok(i)&&from.bag[i]>3),i=>-from.bag[i])
     if(i!==undefined){go({source,target:'town',i,count:Math.min(max,from.bag[i]-3)},from.bag);return 'Xuất phát'}
    }
    go({source:'farm',target:'port',count:1});return 'Xuất phát'
   }
  ],[],[]]
 },
 bistro:({s:{bistro:f,town:city},t,last})=>{
  if(!last)return []
  return [[
   ()=>{
    if(t-f.at<2*60000)return
    f.residents=city.pop;bistro.advance(f,t);f.bonus=0
    return 'Trông quán'
   }
  ],[
   ()=>{if((f.specials?.length||0)>=6)return;const i=Object.keys(f.pantry||{}).find(k=>f.pantry[k]>0&&specials[k]);if(i){bistro.act(f,'cookfarm',{i:Number(i)},true);return 'Nấu món đặc biệt'}},
   ()=>{const i=f.study?-1:ids(bistro.regularCount).findIndex(i=>!f.known.includes(i)&&bistro.level(f)>=bistro.dishes[i][3]);if(i>=0){bistro.act(f,'study',{i},true);return 'Học món mới'}}
  ],[
   ()=>{const i=f.staff.findIndex(v=>v.lv<3);if(i>=0){bistro.act(f,'train',{i},true);return 'Đào tạo'}},
   ()=>{const kind=Object.keys(bistro.hires).find(k=>f.staff.filter(v=>v.role===k).length<3);if(kind){bistro.act(f,'hire',{kind},true);return 'Tuyển người'}}
  ]]
 },
 market:({s:{market:g,town:city},t})=>{
  market.extendInventory(g);g.residents=city.pop
  let served=0
  const open=ids(market.unlocked(g)),act=d=>market.act(g,d,t)
  return [[
   ()=>{const i=g.inventory.findIndex((v,i)=>market.availableItem(g,i)&&v.back>0&&v.shelf<market.capacity(g)/2);if(i>=0){act({op:'stock',i});return 'Xếp kệ'}},
   ()=>{const i=open.find(i=>g.inventory[i].back+g.inventory[i].shelf<4);if(i!==undefined){act({op:'order',i,value:5});return 'Nhập hàng'}}
  ],[
   ()=>{
    // Giỏ chủ đang quét dở thì không giành. Mỗi ca tính tiền tối đa 2 khách.
    if(served>1||g.bill&&t-g.bill.arrived<60000)return
    if(!g.bill){g.next=Math.min(g.next,t);market.tick(g,t)}
    const b=g.bill
    if(!b)return
    b.scanned=b.items.length
    act({op:'pay',bill:b.id,value:b.cash-market.total(b)});served++
    return 'Tính tiền khách'
   }
  ],[
   ()=>{const i=open.find(i=>g.inventory[i].price!==Math.min(99,market.limit(g,i)));if(i!==undefined){act({op:'price',i,value:Math.min(99,market.limit(g,i))});return 'Chỉnh giá'}}
  ]]
 },
 port:({s:{port:g,town:city},t,lv,seed})=>{
  const ctx=()=>({now:t,seed:seed(),pop:city.pop,counts:{}})
  let sent=false
  return [[
   ()=>{const s=g.away.find(s=>s.until<=t&&(!s.cargo||port.held(g)+s.cargo.count<=port.room(g)));if(s){port.act(g,{op:'collect',id:s.id},ctx());return 'Nhận tiền tàu'}}
  ],[
   ()=>{
    // Tàu chủ tự cho cập bến thì để chủ xếp. Mỗi ca gửi tối đa 1 tàu.
    if(sent||g.ships.length>=port.berths(g)||g.away.length>=port.maxVoyages)return
    const plans=ids(port.offerCount(city.pop)).filter(i=>g.offers[i]).map(i=>{
     const load=stow(g,g.offers[i],lv>2)
     return {i,load,pay:port.quote(g.offers[i],load,t).pay}
    })
    const best=least(plans,v=>-v.pay)
    if(!best?.pay)return
    port.act(g,{op:'dock',i:best.i},ctx())
    port.act(g,{op:'sail',id:g.ships.at(-1).id,load:best.load},ctx());sent=true
    return 'Cho tàu xuất bến'
   }
  ],[]]
 },
 tailor:({s:{tailor:g,town:city},t,seed,cash})=>{
  const act=d=>tailor.act(g,d,{now:t,seed:seed(),pop:city.pop})
  // Máy chỉ may được mẫu chủ đã tự may đạt 3 sao.
  const know=()=>ids(tailor.clothes.length).filter(i=>g.best[i]===3&&tailor.clothes[i][5]<=tailor.level(g))
  const next=()=>least(know(),i=>g.bag[tailor.firstWare+i]+g.lines.filter(v=>v.i===i).length*5)
  const batch=i=>{const [,,,cloth,wool]=tailor.clothes[i],busy=tailor.held(g)+g.lines.reduce((a,v)=>a+v.count,0);return Math.min(5,tailor.room(g)-busy,cloth?Math.floor(g.cloth/cloth):5,wool?Math.floor(g.wool/wool):5)}
  return [[
   ()=>{const v=g.lines.find(v=>v.until<=t);if(v){act({op:'gather',id:v.id});return 'Cất đồ may'}},
   ()=>{
    if(g.lines.length>=tailor.machines(g))return
    const i=least(know().filter(i=>batch(i)>0),i=>g.bag[tailor.firstWare+i])
    if(i!==undefined){act({op:'run',i,count:batch(i)});return 'Chạy máy may'}
   }
  ],[
   ()=>{
    const i=next()
    if(i===undefined)return
    for(const [key,use] of [['cloth',tailor.clothes[i][3]],['wool',tailor.clothes[i][4]]]){
     const count=use*5-g[key]
     if(count>0&&count*tailor.goods[key][2]<=cash()){act({op:'buy',key,count});return 'Mua vải'}
    }
   }
  ],[
   ()=>{const i=ids(tailor.clothes.length).find(i=>g.bag[tailor.firstWare+i]>5);if(i!==undefined){act({op:'sell',i,count:Math.min(100,g.bag[tailor.firstWare+i]-5)});return 'Bán đồ may'}}
  ]]
 },
 recycle:({s,t,seed})=>{
  const g=s.recycle,counts=recycle.tally(s,t),at=k=>g.bag[recycle.firstGreen+k]
  const act=d=>recycle.act(g,d,{now:t,seed:seed(),pop:s.town.pop,counts})
  const batch=k=>Math.min(5,recycle.most(g,k),recycle.room(g)-recycle.held(g)-recycle.busy(g))
  let sorted=false
  return [[
   ()=>{const v=g.lines.find(v=>v.until<=t);if(v){act({op:'gather',id:v.id});return 'Cất hàng xanh'}},
   ()=>{
    if(g.lines.length>=recycle.machines(g))return
    const k=least(ids(recycle.recipes.length).filter(k=>recycle.recipes[k][2]<=recycle.level(g)&&batch(k)>0),at)
    if(k!==undefined){act({op:'run',k,count:batch(k)});return 'Chạy máy tái chế'}
   }
  ],[
   // Mỗi ca một chuyến, chỉ nhận rác của chuỗi. Cứ năm món thì nhầm một.
   ()=>{
    if(sorted||g.job)return
    const source=Object.keys(recycle.sources).find(k=>k!=='home'&&recycle.pending(g,counts,k))
    if(!source)return
    sorted=true
    act({op:'pick',source})
    act({op:'sort',moves:recycle.load(g.job).map((v,i)=>{const a=recycle.answer(v);return i%5===4?a==='6'?'0':'6':a})})
    return 'Phân loại rác'
   }
  ],[
   ()=>{
    const o=g.orders.slice(0,recycle.orderCount(s.town.pop)).find(o=>o.items.every(([k,n])=>at(k)>=n))
    if(o){act({op:'order',order:o.seed});return 'Giao đơn xanh'}
   },
   ()=>{const k=ids(recycle.greens.length).find(k=>at(k)>8);if(k!==undefined){act({op:'sell',k,count:Math.min(100,at(k)-8)});return 'Bán hàng xanh'}}
  ]]
 },
 energy:({s,t,seed,cash})=>{
  const g=energy.advance(s.energy,t),counts=energy.tally(s,t)
  const act=d=>energy.act(g,d,{now:t,seed:seed(),pop:s.town.pop,counts})
  let wired=false
  return [[
   ()=>{const at=g.plants.findIndex(p=>p&&energy.dusty(g,p,t));if(at>=0){act({op:'clean',at});return 'Lau trạm phát'}},
   ()=>{if(g.plants.some(p=>p?.kind==='bio')&&energy.fuel(g)<3&&cash()>=energy.fuelPrice*5){act({op:'fuel',count:5});return 'Mua nhiên liệu'}}
  ],[
   // Mỗi ca nối một khu của chuỗi, xoay vòng vài ô nên chỉ đạt 2 sao.
   ()=>{
    if(wired||g.job)return
    const source=Object.keys(energy.sources).find(k=>k!=='home'&&energy.pending(g,counts,k))
    if(!source)return
    wired=true
    act({op:'pick',source})
    const b=energy.board(g.job),moves=b.wires.flatMap(i=>{let k=0;while(energy.turn(b.first[i],k)!==b.goal[i])k++;return Array(k).fill(i)})
    for(let k=0;energy.starsOf(b,moves.length)===3;k++)moves.push(...Array(4).fill(b.wires[k%b.wires.length]))
    act({op:'wire',moves})
    return 'Nối điện'
   }
  ],[
   ()=>{const o=g.orders.slice(0,energy.orderCount(s.town.pop)).find(o=>energy.charge(g)>=o.need);if(o){act({op:'order',order:o.seed});return 'Giao hợp đồng điện'}},
   ()=>{const extra=energy.charge(g)-Math.round(energy.room(g)*.7);if(extra>0){act({op:'sell',count:extra});return 'Bán điện'}}
  ]]
 },
 build:({s,t,seed,cash})=>{
  const g=s.build,counts=build.tally(s,t),at=k=>g.sites.find(v=>build.phase(v,t)===k),act=d=>build.act(g,d,{now:t,seed:seed(),pop:s.town.pop,counts})
  const free=()=>g.sites.length<build.yards(g)
  return [[
   ()=>{const v=at('done');if(v){act({op:'hand',id:v.id});return 'Bàn giao công trình'}},
   // Mỗi loại giữ ít nhất 8 phần, mua từng lô 6 phần.
   ()=>{const k=g.bag.findIndex((n,k)=>n<8&&build.cost(g,k,6,t)<=cash());if(k>=0){act({op:'buy',k,count:6});return 'Mua vật liệu'}}
  ],[
   ()=>{
    const v=!g.open&&at('plan')
    if(!v)return
    const p=build.plan(v.draft),cells=[...p.best]
    // Thêm vài khối khuất phía sau nên chỉ đạt 2 sao, còn ít chỗ thì được 3 sao.
    for(let i=0;i<cells.length&&build.starsOf(p,cells.reduce((a,n)=>a+n,0))===3;i++)if(!cells[i]&&!p.trees.includes(i))cells[i]=1
    act({op:'draw',id:v.id});act({op:'plan',cells})
    return 'Dựng khối'
   },
   ()=>{
    const source=free()&&Object.keys(build.sources).find(k=>k!=='home'&&build.pending(g,counts,k)&&build.enough(g,build.need(k,0)))
    if(source){act({op:'start',source,size:0});return 'Khởi công'}
   }
  ],[
   ()=>{const o=free()&&g.orders.slice(0,build.tenderCount(s.town.pop)).find(o=>build.enough(g,build.tenderNeed(o)));if(o){act({op:'order',order:o.seed});return 'Nhận gói thầu'}}
  ]]
 },
 garage:({s,t,seed,cash})=>{
  const g=s.garage,counts=garage.tally(s,t),at=k=>g.cars.find(v=>garage.phase(v,t)===k),act=d=>garage.act(g,d,{now:t,seed:seed(),pop:s.town.pop,counts})
  const free=()=>g.cars.length<garage.bays(g)
  return [[
   ()=>{const v=at('done');if(v){act({op:'hand',id:v.id});return 'Trả xe'}},
   // Mỗi loại giữ ít nhất 6 phần, mua từng lô 6 phần.
   ()=>{const k=g.bag.findIndex((n,k)=>n<6&&garage.cost(g,k,6,t)<=cash());if(k>=0){act({op:'buy',k,count:6});return 'Mua đồ nghề'}}
  ],[
   ()=>{
    const v=!g.open&&at('fix')
    if(!v)return
    // Bỏ nhánh đèn nên chỉ đạt 2 sao.
    act({op:'lift',id:v.id});act({op:'gear',put:garage.plan(v.draft).sol.filter(o=>o.branch!==2)})
    return 'Lắp hộp máy'
   },
   ()=>{
    const source=free()&&Object.keys(garage.sources).find(k=>k!=='home'&&garage.pending(g,counts,k)&&garage.enough(g,garage.need(k,0)))
    if(source){act({op:'start',source,size:0});return 'Nhận xe'}
   }
  ],[
   ()=>{const o=free()&&g.orders.slice(0,garage.callCount(s.town.pop)).find(o=>garage.enough(g,garage.callNeed(o)));if(o){act({op:'order',order:o.seed});return 'Kéo xe cứu hộ'}}
  ]]
 },
 airport:({s,t,seed,cash})=>{
  const g=s.airport,counts=airport.tally(s,t),at=k=>g.planes.find(v=>airport.phase(v,t)===k),act=d=>airport.act(g,d,{now:t,seed:seed(),pop:s.town.pop,counts})
  const free=()=>g.planes.length<airport.bays(g)
  return [[
   ()=>{const v=at('done');if(v){act({op:'land',id:v.id});return 'Đón máy bay'}},
   // Mỗi loại giữ ít nhất 6 phần, mua từng lô 6 phần.
   ()=>{const k=g.bag.findIndex((n,k)=>n<6&&airport.cost(g,k,6,t)<=cash());if(k>=0){act({op:'buy',k,count:6});return 'Mua đồ dùng'}}
  ],[
   ()=>{
    const v=!g.open&&at('seat')
    if(!v)return
    act({op:'board',id:v.id});act({op:'seat',put:airport.rough(airport.plan(v.draft))})
    return 'Xếp chỗ khách'
   },
   ()=>{
    const source=free()&&Object.keys(airport.sources).find(k=>k!=='home'&&airport.pending(g,counts,k)&&airport.enough(g,airport.need(k,0)))
    if(source){act({op:'start',source,size:0});return 'Nhận chuyến bay'}
   }
  ],[
   ()=>{const o=free()&&g.orders.slice(0,airport.callCount(s.town.pop)).find(o=>airport.enough(g,airport.callNeed(o)));if(o){act({op:'order',order:o.seed});return 'Nhận bao máy bay'}}
  ]]
 },
 furniture:({s,t,seed,cash})=>{
  const g=s.furniture,counts=furniture.tally(s,t),at=k=>g.jobs.find(v=>furniture.phase(v,t)===k),act=d=>furniture.act(g,d,{now:t,seed:seed(),pop:s.town.pop,counts})
  const free=()=>g.jobs.length<furniture.bays(g)
  return [[
   ()=>{const v=at('done');if(v){act({op:'deliver',id:v.id});return 'Giao đồ gỗ'}},
   ()=>{if(furniture.rent(g,counts)>=30){act({op:'collect'});return 'Thu tiền thuê nội thất'}},
   // Mỗi loại giữ ít nhất 6 phần, mua từng lô 6 phần.
   ()=>{const k=g.bag.findIndex((n,k)=>n<6&&furniture.cost(g,k,6,t)<=cash());if(k>=0){act({op:'buy',k,count:6});return 'Mua vật liệu gỗ'}}
  ],[
   ()=>{
    const v=!g.open&&at('saw')
    if(!v)return
    act({op:'saw',id:v.id});act({op:'cut',cuts:furniture.rough(furniture.plan(v.draft))})
    return 'Xẻ gỗ'
   },
   ()=>{
    const source=free()&&Object.keys(furniture.sources).find(k=>k!=='home'&&furniture.pending(g,counts,k)&&furniture.enough(g,furniture.need(k,0)))
    if(source){act({op:'start',source,size:0});return 'Nhận đơn đồ gỗ'}
   }
  ],[
   ()=>{const o=free()&&g.orders.slice(0,furniture.callCount(s.town.pop)).find(o=>furniture.enough(g,furniture.callNeed(o)));if(o){act({op:'order',order:o.seed});return 'Nhận đơn đặc biệt'}}
  ]]
 },
 town:({s:{town:g}})=>{
  const happy=rate=>town.stats({...g,rate}).happy
  let tuned=false
  return [[
   ()=>{if(g.tax+g.rent>=10){town.act(g,{op:'collect'});return 'Thu thuế'}}
  ],[
   // Mức cao nhất mà dân vẫn vui từ 65%. Đổi khi lệch rõ để không nhảy qua lại.
   ()=>{
    if(tuned)return
    tuned=true
    const rate=happy(g.rate)<58?Math.max(1,g.rate-1):g.rate<3&&happy(g.rate+1)>=68?g.rate+1:g.rate
    if(rate!==g.rate){town.act(g,{op:'rate',rate});return 'Chỉnh thuế'}
   }
  ],[
   ()=>{
    if(g.pop<town.stats(g).cap)return
    const p=least(Object.keys(g.land).map(Number).filter(p=>town.home(g,p)?.[2]),p=>town.home(g,p)[2])
    if(p!==undefined){town.act(g,{op:'improve',p});return 'Nâng cấp nhà'}
   }
  ]]
 }
}
// Mọi lối đi không lặp tới điểm giao. Tài xế thường chọn đường nhanh, tài xế giỏi chọn đường nhiều cước nhất.
function road(g,target,count,smart){
 const {blocked}=freight.layout(g.done),end=freight.stops[target]
 let best,value=-Infinity
 const walk=path=>{
  const at=path.at(-1)
  if(at===end){
   const q=freight.quote(g,path,count),v=smart?q.reward:-q.duration
   if(v>value){best=path;value=v}
   return
  }
  for(const q of [at-1,at+1,at-5,at+5])if(freight.adjacent(at,q)&&q!==blocked&&!path.includes(q))walk([...path,q])
 }
 walk([freight.start])
 return best
}
// Dùng cách xếp kín có sẵn của boong tàu. Cấp 3 thay hàng thuê bằng món khách đang thích trong kho.
function stow(g,ship,own){
 const d=port.deck(ship),load=d.solution.map(v=>({...v,item:null}))
 if(!own)return load
 const left=[...g.bag]
 for(const v of load){
  const n=d.pieces[v.k].cells.length
  const i=[ship.order.i,...left.keys()].find(i=>left[i]>=n&&(i===ship.order.i||port.liked(ship,i)))
  if(i!==undefined){v.item=i;left[i]-=n}
 }
 return load
}
// Chạy bù các ca đã qua. `s` là dữ liệu từng trò, trò chưa mở là null. Tiền mỗi trò là phần đóng góp vào ví chung.
export function work(c,s,now,random=Math.random){
 if(!working(c)||!s.town)return false
 let t=Math.max(c.at,now-maxAway)
 const turns=Math.floor((now-t)/shift)
 if(turns<=0)return false
 const money=k=>s[k]?.[purse[k]]||0,total=()=>order.reduce((a,k)=>a+money(k),0)
 const seed=()=>Math.floor(random()*2**31)
 const today=farm.day(now)
 if(c.day!==today){c.day=today;c.log={}}
 if(s.farm)farm.upgrade(s.farm)
 const townRev=s.town.rev
 for(let n=0;n<turns;n++){
  t+=shift
  town.advance(s.town,t)
  for(const k of order){
   const v=c.staff[k],g=s[k]
   if(!v?.on||!g)continue
   const cash=()=>Math.max(0,total()-c.keep)
   const jobs=duties[k]({s,c,t,lv:v.lv,seed,cash,last:n===turns-1}).slice(0,v.lv).flat()
   const log=c.log[k]??={jobs:0,net:0,did:{}}
   const attempt=job=>{
    // Trong lúc làm, trò chỉ thấy phần tiền trên mức để dành.
    const own=money(k),shown=cash()
    g[purse[k]]=shown
    let did
    try{did=job()}catch{}
    let gain=g[purse[k]]-shown
    if(did){
     if(total()-g[purse[k]]+own+gain>=1)gain--
     log.jobs++;log.net+=gain;log.did[did]=(log.did[did]||0)+1
    }
    g[purse[k]]=own+gain
    return did
   }
   for(let left=pace[v.lv-1];left>0&&jobs.some(attempt);)left--
  }
 }
 // Giữ số phiên bản để thị trưởng đang xây dở không bị báo lỗi.
 s.town.rev=townRev
 c.at=t
 return true
}
function check(ok,msg){if(!ok)throw Error(msg)}
// Trả về số xu cần trừ từ ví.
export function manage(c,{op,key,value},{money,open,now}){
 if(op==='keep'){
  check(keeps.includes(value),'Mức để dành không hợp lệ.')
  c.keep=value
  return [0,value?'Nhân viên sẽ luôn chừa lại '+value.toLocaleString('vi')+' xu trong ví.':'Nhân viên được dùng hết tiền trong ví.']
 }
 if(op==='crop'){
  check(value===-1||Number.isInteger(value)&&farm.crops[value],'Chọn loại cây.')
  c.crop=value
  return [0,value<0?'Nông dân sẽ trồng món đang ít nhất trong kho.':'Nông dân sẽ trồng '+farm.crops[value][1].toLowerCase()+'.']
 }
 check(typeof key==='string'&&Object.hasOwn(crew,key),'Chọn nhân viên.')
 const v=c.staff[key],name=crew[key][0]
 if(op==='toggle'){
  check(v,'Chưa thuê người này.')
  if(!working(c))c.at=now
  v.on=!v.on
  return [0,name+(v.on?' đã vào ca.':' đã nghỉ ca.')]
 }
 check(op==='hire','Thao tác không hợp lệ.')
 check(open.includes(key),'Hãy mở cơ sở này một lần trước khi thuê.')
 const cost=prices[v?.lv||0]
 check(cost,'Nhân viên đã ở cấp cao nhất.')
 check(money>=cost,'Ví chung chưa đủ xu.')
 if(!working(c))c.at=now
 if(v)v.lv++
 else c.staff[key]={lv:1,on:true}
 return [cost,v?name+' đã lên cấp '+v.lv+'.':'Đã thuê '+name.toLowerCase()+'. Ca đầu xong sau 5 phút.']
}
