import test from 'node:test'
import assert from 'node:assert/strict'
import {visits,greet,visitNote} from './visit.mjs'
import {minute,slotTime,mats,sources,sizes,tours,tourSize,tourRoom,upgrades,routes,tripNeed,tripTime,level,room,bays,callCount,price,cost,need,enough,tally,pending,cabins,faces,wants,beside,close,plan,happy,starsOf,limit,judge,rough,phase,span,fee,callNeed,fresh,draftOf,act,guide} from './rules.mjs'

const t=1_800_000_000_000,ctx=(now=t,more={})=>({now,seed:77,pop:50,counts:{},...more})
const rich=()=>Object.assign(fresh(5,t),{coins:9999,bag:mats.map(()=>40)})
test('Khoang ghế: cố định theo mã số, luôn có cách để mọi khách đều vui',()=>{
 for(const size of [0,1,2])for(let seed=1;seed<300;seed++){
  const p=plan({seed,size}),[rows,count]=cabins[size]
  assert.equal(p.sol.length,count);assert.equal(new Set(p.sol).size,count);assert.equal(new Set(p.who).size,count)
  assert.ok(p.sol.every(s=>s>=0&&s<rows*4)&&p.who.every(f=>faces.includes(f)))
  assert.ok(p.wishes.every(w=>w.length>0&&w.length<3&&w.every(([k,j])=>wants[k]&&(j===undefined||j<count))))
  assert.equal(starsOf(p,p.sol),3);assert.equal(judge({seed,size},p.sol).stars,3);assert.equal(starsOf(p,p.sol.map((s,i)=>i?s:null)),0)
  assert.ok(starsOf(p,rough(p))>=2)
 }
})
test('Điều ước: cửa sổ, lối đi, hàng đầu, hàng cuối, ngồi cạnh và không ngồi gần',()=>{
 const p={rows:3,count:6,wishes:[[['win']],[['mid']],[['front']],[['back']],[['by',0]],[['off',0]]]}
 assert.deepEqual(happy(p,[4,6,0,11,5,9]),[true,true,true,true,true,true])
 assert.deepEqual(happy(p,[5,7,8,0,6,1]),[false,false,false,false,false,false])
 assert.equal(beside(1,2),false);assert.equal(beside(2,3),true);assert.equal(close(1,5),true);assert.equal(close(3,4),false)
 assert.equal(starsOf(p,[4,6,0,11,5,8]),2);assert.equal(starsOf(p,[4,6,0,1,5,8]),1)
})
test('Chặn bài gửi hỏng',()=>{
 const d={seed:9,size:1},p=plan(d)
 for(const bad of [null,{},[],p.sol.slice(1),[...p.sol,0],p.sol.map(()=>0),p.sol.map((s,i)=>i?s:null),p.sol.map((s,i)=>i?s:-1),p.sol.map((s,i)=>i?s:16),p.sol.map((s,i)=>i?s:.5),p.sol.map((s,i)=>i?s:String(s))])assert.throws(()=>judge(d,bad))
})
test('Một chuyến trọn vòng: nhận khách, xếp chỗ, bay, hạ cánh nhận tiền đúng một lần',()=>{
 const g=fresh(5,t)
 act(g,{op:'start',source:'home',size:0},ctx())
 const id=g.planes[0].id
 assert.throws(()=>act(g,{op:'seat',put:[]},ctx()),/đang mở/)
 act(g,{op:'board',id,fast:true},ctx())
 assert.throws(()=>act(g,{op:'board',id},ctx()),/đang mở/);assert.throws(()=>act(g,{op:'seat',put:[]},ctx()),/chưa có chỗ/)
 act(g,{op:'later'},ctx());act(g,{op:'board',id,fast:true},ctx())
 const p=plan(draftOf(g));act(g,{op:'seat',put:p.sol},ctx(t+5000))
 assert.equal(g.open,null);assert.equal(g.planes[0].fast,true);assert.equal(phase(g.planes[0],t+6000),'fly')
 assert.throws(()=>act(g,{op:'land',id},ctx(t+6000)),/chưa hạ cánh/)
 const end=ctx(t+5000+span(g,0)),got=fee(g,g.planes[0],3,true)
 act(g,{op:'land',id},end)
 assert.equal(g.coins,got);assert.equal(g.flown,1);assert.equal(g.seated,p.count);assert.throws(()=>act(g,{op:'land',id},end))
 // Quá giờ thì mất phần thưởng nhanh tay, tiền gốc vẫn đủ.
 act(g,{op:'start',source:'home',size:0},end);act(g,{op:'board',id:2,fast:true},end)
 const q=plan(draftOf(g));act(g,{op:'seat',put:q.sol},ctx(end.now+limit(q)+3000));assert.equal(g.planes[0].fast,false)
})
test('Ví rỗng vẫn chơi được và mọi chuyến đều có lãi',()=>{
 const g=fresh(5,t);g.bag=g.bag.map(()=>0)
 act(g,{op:'start',source:'home',size:0},ctx())
 assert.throws(()=>act(g,{op:'buy',k:0,count:1},ctx()),/đủ xu/);assert.deepEqual(g.bag,mats.map(()=>0))
 for(const source of Object.keys(sources))for(const size of [0,1,2]){
  const base=need(source,size).reduce((a,n,k)=>a+n*mats[k][2],0),top=need(source,size).reduce((a,n,k)=>a+n*(mats[k][2]+2),0)
  assert.ok(fee(g,{source,size},1)>top*.8,source+size);assert.ok(fee(g,{source,size},3)>base+8)
 }
})
test('Khách đặt vé đến từ việc thật, tối đa ba chuyến chờ',()=>{
 const g=rich(),counts=tally({farm:{xp:50},garage:{fixed:5},town:{tick:10,at:t-20*minute}},t)
 assert.equal(counts.farm,50);assert.equal(counts.town,30);assert.equal(counts.garage,5);assert.equal(counts.port,0)
 assert.equal(pending(g,counts,'farm'),2);assert.equal(pending(g,counts,'garage'),2);assert.equal(pending(g,counts,'home'),1);assert.equal(pending(g,{farm:9999},'farm'),3)
 act(g,{op:'start',source:'farm',size:0},ctx(t,{counts}));assert.equal(pending(g,counts,'farm'),1)
 const full=rich();act(full,{op:'start',source:'farm',size:0},ctx(t,{counts:{farm:9999}}));assert.equal(pending(full,{farm:9999},'farm'),2)
 assert.throws(()=>act(g,{op:'start',source:'port',size:0},ctx(t,{counts})),/chưa có khách/)
 assert.throws(()=>act(g,{op:'start',source:'farm',size:2},ctx(t,{counts})),/mở khóa/)
 assert.throws(()=>act(g,{op:'start',source:'__proto__',size:0},ctx(t,{counts})),/Chọn/)
 act(g,{op:'start',source:'home',size:0},ctx(t,{counts}));assert.throws(()=>act(g,{op:'start',source:'home',size:0},ctx(t,{counts})),/bận/)
})
test('Bao máy bay: trả cao hơn, đổi được, số lượng theo dân',()=>{
 const g=rich(),o=g.orders[0],bag=[...g.bag]
 assert.deepEqual([0,8,30].map(callCount),[1,2,3])
 assert.throws(()=>act(g,{op:'order',order:g.orders[1].seed},ctx(t,{pop:0})),/không còn/)
 act(g,{op:'order',order:o.seed},ctx());assert.deepEqual(g.bag,bag.map((n,k)=>n-callNeed(o)[k]))
 assert.ok(fee(g,g.planes[0])>fee(g,{source:o.source,size:o.size}));assert.notEqual(g.orders[0].seed,o.seed)
 act(g,{op:'skip',order:g.orders[1].seed},ctx());assert.throws(()=>act(g,{op:'skip',order:g.orders[2].seed},ctx()),/Chờ/)
})
test('Đường bay mới: mở, xếp chỗ, khai trương, sơn máy bay rồi tăng tiền công',()=>{
 const g=rich(),before=fee(g,{source:'home',size:0})
 assert.throws(()=>act(g,{op:'open',k:7},ctx()),/cấp/);assert.throws(()=>act(g,{op:'open',k:'0'},ctx()))
 act(g,{op:'open',k:0},ctx());assert.equal(g.coins,9999-routes[0][2]);assert.throws(()=>act(g,{op:'open',k:0},ctx()),/đã mở/)
 assert.throws(()=>act(g,{op:'trip',k:0},ctx()),/xếp chỗ/)
 act(g,{op:'board',k:0},ctx());act(g,{op:'seat',put:plan(draftOf(g)).sol},ctx());assert.equal(g.lanes[0].stars,3)
 act(g,{op:'trip',k:0},ctx());assert.equal(g.bag[0],40-tripNeed(0)[0]);assert.throws(()=>act(g,{op:'paint',k:0,paint:1,decal:1},ctx()),/chưa về/)
 const done=ctx(t+tripTime);assert.throws(()=>act(g,{op:'paint',k:0,paint:88,decal:1},done),/Chọn/)
 act(g,{op:'paint',k:0,paint:1,decal:1},done);const xp=g.xp
 assert.equal(g.lanes[0].step,3);assert.ok(fee(g,{source:'farm',size:2})>fee(rich(),{source:'farm',size:2}));assert.ok(fee(g,{source:'home',size:0})>=before)
 act(g,{op:'paint',k:0,paint:4,decal:0},done);assert.equal(g.xp,xp);assert.equal(g.lanes[0].paint,4)
 for(const k of routes.keys()){assert.ok(plan(draftOf(g,{lane:k})).sol.length);assert.ok(tripNeed(k).every(n=>n<=40))}
})
test('Đưa đoàn khách: có lãi, cộng dồn tối đa ba đoàn, mỗi lượt trả đúng một lần',()=>{
 assert.deepEqual(Object.keys(tours),Object.keys(sources).slice(1));assert.deepEqual(Object.keys(visits),Object.keys(tours))
 for(const [k,[,,list]] of Object.entries(tours))assert.ok(visits[k][0]*visits[k][1]>list.reduce((a,n,i)=>a+n*(mats[i][2]+2),0),k)
 const g=rich(),n=visits.farm[0];let left=guide(g,'farm',undefined)
 assert.equal(left,n);assert.deepEqual(g.bag,mats.map((_,k)=>40-tours.farm[2][k]))
 left=guide(g,'farm',left);left=guide(g,'farm',left);assert.equal(left,tourRoom(g,'farm'))
 const bag=[...g.bag];assert.throws(()=>guide(g,'farm',left),/đông khách/);assert.deepEqual(g.bag,bag)
 const v={tour:1};assert.ok(visitNote(v,'farm'));assert.equal(greet(v,'farm'),visits.farm[1]);assert.equal(greet(v,'farm'),0);assert.equal(v.tour,0);assert.equal(greet({},'farm'),0);assert.equal(visitNote(v,'farm'),'')
 g.up.guide=2;assert.ok(tourSize(g,'farm')>n);g.bag=g.bag.map(()=>0);assert.throws(()=>guide(g,'town',0),/chưa đủ/)
})
test('Mua đồ dùng theo giá, kho có giới hạn, nâng cấp tới tối đa',()=>{
 const g=rich();g.bag=mats.map(()=>0)
 act(g,{op:'buy',k:2,count:10},ctx());assert.equal(g.coins,9999-cost(g,2,10,t));assert.equal(g.bag[2],10)
 assert.throws(()=>act(g,{op:'buy',k:2,count:31},ctx()),/đủ chỗ/)
 for(const bad of [{k:9,count:1},{k:0,count:0},{k:0,count:1.5},{k:'0',count:1}])assert.throws(()=>act(g,{op:'buy',...bad},ctx()))
 for(let k=0;k<60;k++)assert.ok(price(0,t+k*slotTime)>=2)
 for(const [key,[,,,list]] of Object.entries(upgrades)){for(const _ of list)act(g,{op:'upgrade',key},ctx());assert.throws(()=>act(g,{op:'upgrade',key},ctx()),/tối đa/)}
 assert.equal(bays(g),4);assert.equal(room(g),200);assert.equal(level({xp:80}),3);assert.ok(span(g,0)<sizes[0][3]*minute);assert.ok(span({...g,wing:3},0)<span(g,0));assert.ok(span({...g,care:t+1},0,t)<span(g,0,t));assert.ok(enough(g,[0,10,10,0,0])===false)
 assert.throws(()=>act(g,{op:'upgrade',key:'toString'},ctx()));assert.throws(()=>act(g,{op:'x'},ctx()))
})
