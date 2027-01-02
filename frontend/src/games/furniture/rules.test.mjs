import test from 'node:test'
import assert from 'node:assert/strict'
import {praise,rates,decorNote} from './decor.mjs'
import {minute,slotTime,mats,sources,sizes,rooms,decorNeed,rentMax,upgrades,models,glueNeed,glueTime,level,room,bays,callCount,price,cost,need,enough,tally,pending,praised,rate,rent,decorate,boards,plan,right,overlap,starsOf,limit,judge,rough,phase,span,fee,callNeed,fresh,draftOf,act} from './rules.mjs'

const t=1_800_000_000_000,ctx=(now=t,more={})=>({now,seed:77,pop:50,counts:{},...more})
const rich=()=>Object.assign(fresh(5,t),{coins:9999,bag:mats.map(()=>40)})
test('Tấm gỗ: cố định theo mã số, xẻ kín, mỗi miếng đúng một con số',()=>{
 for(const size of [0,1,2])for(let seed=1;seed<300;seed++){
  const p=plan({seed,size}),[side,max]=boards[size]
  assert.ok(p.count>=5&&p.count<=side*side/2);assert.equal(p.sol.reduce((a,r)=>a+r[2]*r[3],0),side*side)
  assert.ok(p.sol.every((r,i)=>r[2]*r[3]>1&&r[2]*r[3]<=max+3&&p.sol.every((o,j)=>j===i||!overlap(r,o))&&right(p,r)))
  assert.equal(judge({seed,size},p.sol).stars,3);assert.equal(starsOf(p,[]),0);assert.equal(starsOf(p,rough(p)),2)
 }
})
test('Miếng đúng: một con số duy nhất bằng số ô',()=>{
 const p={side:3,count:3,marks:[[0,0,3],[1,1,4],[0,2,2]]}
 assert.equal(right(p,[0,0,3,1]),true);assert.equal(right(p,[0,0,1,3]),false);assert.equal(right(p,[1,1,2,2]),true);assert.equal(right(p,[0,0,2,2]),false);assert.equal(right(p,[2,0,1,1]),false)
 assert.equal(starsOf(p,[[0,0,3,1],[1,1,2,2]]),1)
})
test('Chặn bài gửi hỏng',()=>{
 const d={seed:9,size:1},p=plan(d),[a,...rest]=p.sol
 for(const bad of [null,{},[],[...p.sol,a],[[...a,1],...rest],[a.map(String),...rest],[[-1,0,2,1],...rest],[[a[0],a[1],99,1],...rest],[[a[0],a[1],0,0],...rest],[[a[0],a[1],.5,1],...rest],[null,...rest],'abcd'])assert.throws(()=>judge(d,bad))
})
test('Một đơn trọn vòng: nhận, xẻ gỗ, chờ khô, giao nhận tiền đúng một lần',()=>{
 const g=fresh(5,t)
 act(g,{op:'start',source:'home',size:0},ctx())
 const id=g.jobs[0].id
 assert.throws(()=>act(g,{op:'cut',cuts:[]},ctx()),/đang mở/)
 act(g,{op:'saw',id,fast:true},ctx())
 assert.throws(()=>act(g,{op:'saw',id},ctx()),/đang mở/);assert.throws(()=>act(g,{op:'cut',cuts:[]},ctx()),/chưa đúng/)
 act(g,{op:'later'},ctx());act(g,{op:'saw',id,fast:true},ctx())
 const p=plan(draftOf(g));act(g,{op:'cut',cuts:p.sol},ctx(t+5000))
 assert.equal(g.open,null);assert.equal(g.jobs[0].fast,true);assert.equal(phase(g.jobs[0],t+6000),'dry')
 assert.throws(()=>act(g,{op:'deliver',id},ctx(t+6000)),/chưa khô/)
 const end=ctx(t+5000+span(g,0)),got=fee(g,g.jobs[0],3,true);g.tour=1
 act(g,{op:'deliver',id},end)
 assert.ok(g.coins>got);assert.equal(g.tour,0);assert.equal(g.crafted,1);assert.equal(g.sawn,p.count);assert.throws(()=>act(g,{op:'deliver',id},end))
 // Quá giờ thì mất phần thưởng nhanh tay, tiền gốc vẫn đủ.
 act(g,{op:'start',source:'home',size:0},end);act(g,{op:'saw',id:2,fast:true},end)
 const q=plan(draftOf(g));act(g,{op:'cut',cuts:q.sol},ctx(end.now+limit(q)+3000));assert.equal(g.jobs[0].fast,false)
})
test('Ví rỗng vẫn chơi được và mọi đơn đều có lãi',()=>{
 const g=fresh(5,t);g.bag=g.bag.map(()=>0)
 act(g,{op:'start',source:'home',size:0},ctx())
 assert.throws(()=>act(g,{op:'buy',k:0,count:1},ctx()),/đủ xu/);assert.deepEqual(g.bag,mats.map(()=>0))
 for(const source of Object.keys(sources))for(const size of [0,1,2]){
  const base=need(source,size).reduce((a,n,k)=>a+n*mats[k][2],0),top=need(source,size).reduce((a,n,k)=>a+n*(mats[k][2]+2),0)
  assert.ok(fee(g,{source,size},1)>top*.8,source+size);assert.ok(fee(g,{source,size},3)>base+8)
 }
})
test('Đơn đặt hàng đến từ việc thật, tối đa ba đơn chờ',()=>{
 const g=rich(),counts=tally({farm:{xp:50},airport:{flown:5},town:{tick:10,at:t-20*minute}},t)
 assert.equal(counts.farm,50);assert.equal(counts.town,30);assert.equal(counts.airport,5);assert.equal(counts.port,0)
 assert.equal(pending(g,counts,'farm'),2);assert.equal(pending(g,counts,'airport'),2);assert.equal(pending(g,counts,'home'),1);assert.equal(pending(g,{farm:9999},'farm'),3)
 act(g,{op:'start',source:'farm',size:0},ctx(t,{counts}));assert.equal(pending(g,counts,'farm'),1)
 assert.throws(()=>act(g,{op:'start',source:'port',size:0},ctx(t,{counts})),/chưa cần/)
 assert.throws(()=>act(g,{op:'start',source:'farm',size:2},ctx(t,{counts})),/mở khóa/)
 assert.throws(()=>act(g,{op:'start',source:'__proto__',size:0},ctx(t,{counts})),/Chọn/)
 act(g,{op:'start',source:'home',size:0},ctx(t,{counts}));assert.throws(()=>act(g,{op:'start',source:'home',size:0},ctx(t,{counts})),/bận/)
})
test('Đơn đặc biệt: trả cao hơn, đổi được, số lượng theo dân',()=>{
 const g=rich(),o=g.orders[0],bag=[...g.bag]
 assert.deepEqual([0,8,30].map(callCount),[1,2,3])
 assert.throws(()=>act(g,{op:'order',order:g.orders[1].seed},ctx(t,{pop:0})),/không còn/)
 act(g,{op:'order',order:o.seed},ctx());assert.deepEqual(g.bag,bag.map((n,k)=>n-callNeed(o)[k]))
 assert.ok(fee(g,g.jobs[0])>fee(g,{source:o.source,size:o.size}));assert.notEqual(g.orders[0].seed,o.seed)
 act(g,{op:'skip',order:g.orders[1].seed},ctx());assert.throws(()=>act(g,{op:'skip',order:g.orders[2].seed},ctx()),/Chờ/)
})
test('Mẫu độc đáo: mở, xẻ gỗ, dán keo, sơn rồi tăng tiền công',()=>{
 const g=rich()
 assert.throws(()=>act(g,{op:'learn',k:7},ctx()),/cấp/);assert.throws(()=>act(g,{op:'learn',k:'0'},ctx()))
 act(g,{op:'learn',k:0},ctx());assert.equal(g.coins,9999-models[0][2]);assert.throws(()=>act(g,{op:'learn',k:0},ctx()),/đã mở/)
 assert.throws(()=>act(g,{op:'glue',k:0},ctx()),/xẻ gỗ/)
 act(g,{op:'saw',k:0},ctx());act(g,{op:'cut',cuts:plan(draftOf(g)).sol},ctx());assert.equal(g.models[0].stars,3)
 act(g,{op:'glue',k:0},ctx());assert.equal(g.bag[0],40-glueNeed(0)[0]);assert.throws(()=>act(g,{op:'paint',k:0,paint:1,decal:1},ctx()),/chưa khô/)
 const done=ctx(t+glueTime);assert.throws(()=>act(g,{op:'paint',k:0,paint:88,decal:1},done),/Chọn/)
 act(g,{op:'paint',k:0,paint:1,decal:1},done);const xp=g.xp
 assert.equal(g.models[0].step,3);assert.ok(fee(g,{source:'farm',size:2})>fee(rich(),{source:'farm',size:2}))
 act(g,{op:'paint',k:0,paint:4,decal:0},done);assert.equal(g.xp,xp);assert.equal(g.models[0].paint,4)
 for(const k of models.keys()){assert.ok(plan(draftOf(g,{model:k})).sol.length);assert.ok(glueNeed(k).every(n=>n<=40))}
})
test('Bày nội thất: ba món mỗi nơi, tiền thuê theo việc thật, thu đúng một lần',()=>{
 const keys=Object.keys(sources).slice(1)
 assert.deepEqual(Object.keys(rooms),keys);assert.deepEqual(Object.keys(praise),keys)
 for(const k of keys){assert.equal(rooms[k].length,3);assert.equal(praise[k][0],sources[k][3])}
 const g=rich(),counts={farm:100}
 assert.equal(decorate(g,'farm',counts),1);assert.deepEqual(g.bag,mats.map((_,k)=>40-decorNeed[0][k]))
 // Việc làm trước khi bày không được tính.
 assert.equal(rent(g,counts),0);assert.throws(()=>act(g,{op:'collect'},ctx(t,{counts})),/Chưa có/)
 const later={farm:100+24*2+5};assert.equal(rent(g,later),2*rates[1])
 const had=g.coins;act(g,{op:'collect'},ctx(t,{counts:later}));assert.equal(g.coins,had+2*rates[1]);assert.equal(rent(g,later),0);assert.equal(praised(g,{farm:later.farm+19},'farm'),1)
 assert.equal(decorate(g,'farm',later),2);assert.equal(decorate(g,'farm',later),3);assert.throws(()=>decorate(g,'farm',later),/đủ ba/)
 // Để lâu chỉ giữ tối đa mười lượt, thu xong không được tính lại phần dư.
 const huge={farm:99999};assert.equal(rent(g,huge),rentMax*rates[3]);act(g,{op:'collect'},ctx(t,{counts:huge}));assert.equal(rent(g,huge),0)
 g.up.till=2;assert.ok(rate(g,'farm')>rates[3]);g.bag=g.bag.map(()=>0);assert.throws(()=>decorate(g,'town',{}),/chưa đủ/);assert.equal(g.decor.town,undefined)
 assert.equal(decorNote({},'farm'),'');assert.match(decorNote({decor:2},'farm'),/2\/3/)
})
test('Mua vật liệu theo giá, kho có giới hạn, nâng cấp tới tối đa',()=>{
 const g=rich();g.bag=mats.map(()=>0)
 act(g,{op:'buy',k:2,count:10},ctx());assert.equal(g.coins,9999-cost(g,2,10,t));assert.equal(g.bag[2],10)
 assert.throws(()=>act(g,{op:'buy',k:2,count:31},ctx()),/đủ chỗ/)
 for(const bad of [{k:9,count:1},{k:0,count:0},{k:0,count:1.5},{k:'0',count:1}])assert.throws(()=>act(g,{op:'buy',...bad},ctx()))
 for(let k=0;k<60;k++)assert.ok(price(2,t+k*slotTime)>=3)
 for(const [key,[,,,list]] of Object.entries(upgrades)){for(const _ of list)act(g,{op:'upgrade',key},ctx());assert.throws(()=>act(g,{op:'upgrade',key},ctx()),/tối đa/)}
 assert.equal(bays(g),4);assert.equal(room(g),200);assert.equal(level({xp:80}),3);assert.ok(span(g,0)<sizes[0][3]*minute);assert.ok(span({...g,wing:3},0)<span(g,0));assert.ok(span({...g,care:t+1},0,t)<span(g,0,t));assert.ok(enough(g,[0,10,10,0,0])===false)
 assert.throws(()=>act(g,{op:'upgrade',key:'toString'},ctx()));assert.throws(()=>act(g,{op:'x'},ctx()))
})
