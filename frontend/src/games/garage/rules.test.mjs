import test from 'node:test'
import assert from 'node:assert/strict'
import {minute,hour,slotTime,mats,sources,sizes,cares,careRoom,careTime,upgrades,classics,bodyNeed,bodyTime,level,room,bays,callCount,price,cost,need,enough,tally,pending,radii,boards,plan,wheels,blocked,turn,starsOf,limit,judge,phase,span,fee,callNeed,fresh,draftOf,act,serve} from './rules.mjs'

const t=1_800_000_000_000,ctx=(now=t,more={})=>({now,seed:77,pop:50,counts:{},...more})
const rich=()=>Object.assign(fresh(5,t),{coins:9999,bag:mats.map(()=>40)})
test('Hộp máy: cố định theo mã số, chưa chạy lúc đầu và luôn có lời giải ba sao',()=>{
 for(const size of [0,1,2])for(let seed=1;seed<150;seed++){
  const p=plan({seed,size}),[w,h]=boards[size],all=wheels(p,p.sol)
  assert.equal(starsOf(p,turn(p,[])),0)
  assert.equal(judge({seed,size},p.sol).stars,3)
  for(const o of all)assert.ok(o.x-radii[o.s]>=0&&o.y-radii[o.s]>=0&&o.x+radii[o.s]<=w&&o.y+radii[o.s]<=h)
  for(const s of [0,1,2])assert.ok(p.sol.filter(v=>v.s===s).length<=p.tray[s])
  for(const [i,a] of p.pegs.entries())for(const b of p.pegs.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=1.69)
  assert.equal(new Set(p.sol.map(v=>v.peg)).size,p.sol.length)
  assert.equal(starsOf(p,turn(p,p.sol.filter(v=>v.branch!==2))),2)
  assert.equal(starsOf(p,turn(p,p.sol.filter(v=>!v.branch))),1)
  assert.equal(starsOf(p,turn(p,p.sol.filter(v=>v.branch))),0)
 }
})
test('Hai bánh kề quay ngược chiều, vòng ba bánh thì kẹt, sai chiều thì chưa được sao',()=>{
 const p={fixed:[{x:0,y:0,s:0},{x:4,y:0,s:0},{x:9,y:9,s:0},{x:20,y:9,s:0}],pegs:[{x:2,y:0},{x:1,y:Math.sqrt(3)}],way:1}
 const one=turn(p,[{peg:0,s:0}])
 assert.deepEqual(one.spin,[1,1,0,0,-1]);assert.equal(one.jam,false);assert.equal(starsOf(p,one),1)
 assert.equal(starsOf({...p,way:-1},one),0)
 const bad=turn(p,[{peg:0,s:0},{peg:1,s:0}])
 assert.equal(bad.jam,true);assert.equal(starsOf(p,bad),0)
 assert.equal(blocked(p,[],0,1),true);assert.equal(blocked(p,[{peg:0,s:0}],0,0),false)
})
test('Chặn bài gửi hỏng',()=>{
 const d={seed:9,size:1},p=plan(d)
 for(const bad of [null,{},[],[null],[{peg:0}],[{peg:-1,s:0}],[{peg:99,s:0}],[{peg:0,s:3}],[{peg:.5,s:0}],[{peg:'0',s:0}],[...p.sol,p.sol[0]],p.pegs.map((_,peg)=>({peg,s:2}))])assert.throws(()=>judge(d,bad))
})
test('Sửa một xe trọn vòng: nhận, lắp, chờ sơn, trả xe và nhận tiền đúng một lần',()=>{
 const g=fresh(5,t)
 act(g,{op:'start',source:'home',size:0},ctx())
 const id=g.cars[0].id
 assert.throws(()=>act(g,{op:'gear',put:[]},ctx()),/đang mở/)
 act(g,{op:'lift',id,fast:true},ctx())
 assert.throws(()=>act(g,{op:'lift',id},ctx()),/đang mở/)
 assert.throws(()=>act(g,{op:'gear',put:[]},ctx()),/chưa chạy/)
 act(g,{op:'later'},ctx());act(g,{op:'lift',id,fast:true},ctx())
 const p=plan(draftOf(g));act(g,{op:'gear',put:p.sol},ctx(t+5000))
 assert.equal(g.open,null);assert.equal(g.cars[0].fast,true);assert.equal(phase(g.cars[0],t+6000),'dry')
 assert.throws(()=>act(g,{op:'hand',id},ctx(t+6000)),/chưa xong/)
 const end=ctx(t+5000+span(g,0)),got=fee(g,g.cars[0],3,true)
 act(g,{op:'hand',id},end)
 assert.equal(g.coins,got);assert.equal(g.fixed,1);assert.equal(g.cogs,p.sol.length);assert.throws(()=>act(g,{op:'hand',id},end))
 // Quá giờ thì mất phần thưởng nhanh tay, tiền gốc vẫn đủ.
 act(g,{op:'start',source:'home',size:0},end);act(g,{op:'lift',id:2,fast:true},end)
 const q=plan(draftOf(g));act(g,{op:'gear',put:q.sol},ctx(end.now+limit(q)+3000));assert.equal(g.cars[0].fast,false)
})
test('Ví rỗng vẫn chơi được và mọi xe đều có lãi',()=>{
 const g=fresh(5,t);g.bag=g.bag.map(()=>0)
 act(g,{op:'start',source:'home',size:0},ctx())
 assert.throws(()=>act(g,{op:'buy',k:0,count:1},ctx()),/đủ xu/);assert.deepEqual(g.bag,mats.map(()=>0))
 for(const source of Object.keys(sources))for(const size of [0,1,2]){
  const top=need(source,size).reduce((a,n,k)=>a+n*(mats[k][2]+2),0)
  assert.ok(fee(g,{source,size},1)>top*.8,source+size)
  assert.ok(fee(g,{source,size},3)>need(source,size).reduce((a,n,k)=>a+n*mats[k][2],0)+8)
 }
})
test('Xe hỏng đến từ việc thật, tối đa ba xe chờ',()=>{
 const g=rich(),counts=tally({farm:{xp:50},build:{built:5},town:{tick:10,at:t-20*minute}},t)
 assert.equal(counts.farm,50);assert.equal(counts.town,30);assert.equal(counts.build,5);assert.equal(counts.port,0)
 assert.equal(pending(g,counts,'farm'),2);assert.equal(pending(g,counts,'build'),2);assert.equal(pending(g,counts,'home'),1);assert.equal(pending(g,{farm:9999},'farm'),3)
 act(g,{op:'start',source:'farm',size:0},ctx(t,{counts}));assert.equal(pending(g,counts,'farm'),1)
 const full=rich();act(full,{op:'start',source:'farm',size:0},ctx(t,{counts:{farm:9999}}));assert.equal(pending(full,{farm:9999},'farm'),2)
 assert.throws(()=>act(g,{op:'start',source:'port',size:0},ctx(t,{counts})),/chưa có xe/)
 assert.throws(()=>act(g,{op:'start',source:'farm',size:2},ctx(t,{counts})),/mở khóa/)
 assert.throws(()=>act(g,{op:'start',source:'__proto__',size:0},ctx(t,{counts})),/Chọn/)
 act(g,{op:'start',source:'home',size:0},ctx(t,{counts}));assert.throws(()=>act(g,{op:'start',source:'home',size:0},ctx(t,{counts})),/bận/)
})
test('Cuộc gọi cứu hộ: trả cao hơn, đổi được, số lượng theo dân',()=>{
 const g=rich(),o=g.orders[0],bag=[...g.bag]
 assert.deepEqual([0,8,30].map(callCount),[1,2,3])
 assert.throws(()=>act(g,{op:'order',order:g.orders[1].seed},ctx(t,{pop:0})),/không còn/)
 act(g,{op:'order',order:o.seed},ctx());assert.deepEqual(g.bag,bag.map((n,k)=>n-callNeed(o)[k]))
 assert.ok(fee(g,g.cars[0])>fee(g,{source:o.source,size:o.size}));assert.notEqual(g.orders[0].seed,o.seed)
 act(g,{op:'skip',order:g.orders[1].seed},ctx());assert.throws(()=>act(g,{op:'skip',order:g.orders[2].seed},ctx()),/Chờ/)
})
test('Xe cổ: kéo về, sửa máy, gò vỏ, sơn rồi tăng tiền công; sơn lại không tính thêm',()=>{
 const g=rich(),before=fee(g,{source:'home',size:0})
 assert.throws(()=>act(g,{op:'tow',k:7},ctx()),/cấp/);assert.throws(()=>act(g,{op:'tow',k:'0'},ctx()))
 act(g,{op:'tow',k:0},ctx());assert.equal(g.coins,9999-classics[0][1]);assert.throws(()=>act(g,{op:'tow',k:0},ctx()),/đã ở/)
 assert.throws(()=>act(g,{op:'body',k:0},ctx()),/sửa máy/)
 act(g,{op:'lift',k:0},ctx());act(g,{op:'gear',put:plan(draftOf(g)).sol},ctx());assert.equal(g.old[0].stars,3)
 act(g,{op:'body',k:0},ctx());assert.equal(g.bag[0],40-bodyNeed(0)[0]);assert.throws(()=>act(g,{op:'paint',k:0,paint:1,decal:1},ctx()),/chưa gò/)
 const done=ctx(t+bodyTime);assert.throws(()=>act(g,{op:'paint',k:0,paint:88,decal:1},done),/Chọn/)
 act(g,{op:'paint',k:0,paint:1,decal:1},done);const xp=g.xp
 assert.equal(g.old[0].step,3);assert.ok(fee(g,{source:'farm',size:2})>fee(rich(),{source:'farm',size:2}));assert.ok(fee(g,{source:'home',size:0})>=before)
 act(g,{op:'paint',k:0,paint:4,decal:0},done);assert.equal(g.xp,xp);assert.equal(g.old[0].paint,4)
 for(const k of classics.keys())assert.ok(plan(draftOf(g,{old:k})).sol.length)
})
test('Bảo dưỡng cộng dồn tối đa 12 giờ',()=>{
 const g=rich(),one=serve(g,'farm',undefined,t)
 assert.equal(one,t+3*hour);assert.deepEqual(g.bag,mats.map((_,k)=>40-cares.farm[2][k]))
 assert.equal(serve(g,'farm',t-hour,t),t+3*hour)
 let end=one;for(let k=0;k<3;k++)end=serve(g,'freight',end,t)
 assert.equal(end,t+careRoom);const bag=[...g.bag];assert.throws(()=>serve(g,'freight',end,t),/còn rất tốt/);assert.deepEqual(g.bag,bag)
 g.up.oil=2;assert.equal(careTime(g),5*hour)
 g.bag=g.bag.map(()=>0);assert.throws(()=>serve(g,'town',0,t),/chưa đủ/)
 assert.deepEqual(Object.keys(cares),Object.keys(sources).slice(1))
})
test('Mua đồ nghề theo giá, tủ có giới hạn, nâng cấp tới tối đa',()=>{
 const g=rich();g.bag=mats.map(()=>0)
 act(g,{op:'buy',k:2,count:10},ctx());assert.equal(g.coins,9999-cost(g,2,10,t));assert.equal(g.bag[2],10)
 assert.throws(()=>act(g,{op:'buy',k:2,count:31},ctx()),/đủ chỗ/)
 for(const bad of [{k:9,count:1},{k:0,count:0},{k:0,count:1.5},{k:'0',count:1}])assert.throws(()=>act(g,{op:'buy',...bad},ctx()))
 for(let k=0;k<60;k++)assert.ok(price(0,t+k*slotTime)>=2)
 for(const [key,[,,,list]] of Object.entries(upgrades)){for(const _ of list)act(g,{op:'upgrade',key},ctx());assert.throws(()=>act(g,{op:'upgrade',key},ctx()),/tối đa/)}
 assert.equal(bays(g),4);assert.equal(room(g),200);assert.equal(level({xp:80}),3);assert.ok(span(g,0)<sizes[0][3]*minute);assert.ok(enough(g,[0,10,10,0,0])===false)
 assert.throws(()=>act(g,{op:'upgrade',key:'toString'},ctx()));assert.throws(()=>act(g,{op:'x'},ctx()))
})
