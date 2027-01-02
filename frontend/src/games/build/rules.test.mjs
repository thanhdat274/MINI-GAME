import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,act,plan,judge,fits,views,starsOf,pending,sources,sizes,mats,price,cost,span,phase,fee,need,raise,wingNeed,wings,level,room,tenderNeed,worth,minute,limit} from './rules.mjs'
const t=1e9,ctx=(now=t,counts={},pop=0)=>({now,seed:77,pop,counts})
const full=()=>{const g=fresh(3,t);g.up.store=3;g.bag=[200,200,200,200,200];g.coins=5000;return g}
const sum=a=>a.reduce((s,v)=>s+v,0)
test('Mọi bản vẽ đều dựng được và lời giải mẫu khớp hai mặt nhìn',()=>{
 for(let seed=1;seed<400;seed++)for(let size=0;size<3;size++){
  const d={seed,size,trees:seed%(size+3)},p=plan(d),r=judge(d,p.best)
  assert.equal(r.stars,3);assert.equal(r.count,p.par);assert.equal(p.trees.length,d.trees)
 }
})
test('Số khối mẫu đúng là ít nhất, so với thử hết mọi cách trên bảng 3 nhân 3',()=>{
 for(let seed=1;seed<12;seed++){
  const p=plan({seed,size:0,trees:seed%3});let best=99
  const go=(i,cells,n)=>{
   if(n>=best)return
   if(i===9){if(fits(p,cells))best=n;return}
   const top=p.trees.includes(i)?0:Math.min(p.front[i%3],p.side[Math.floor(i/3)])
   for(let h=0;h<=top;h++){cells[i]=h;go(i+1,cells,n+h)}
   cells[i]=0
  }
  go(0,Array(9).fill(0),0);assert.equal(p.par,best)
 }
})
test('Không nhận bài sai, xây lên cây hoặc dữ liệu lạ; xây thừa bị bớt sao',()=>{
 const d={seed:5,size:1,trees:2},p=plan(d),bad=(c)=>assert.throws(()=>judge(d,c))
 bad();bad([]);bad(Array(16).fill(0));bad(p.best.map(String));bad(p.best.map(v=>v+.5))
 const tree=[...p.best];tree[p.trees[0]]=1;bad(tree)
 const fat=p.best.map((_,i)=>p.trees.includes(i)?0:Math.min(p.front[i%4],p.side[Math.floor(i/4)]))
 assert.ok(fits(p,fat));assert.ok(judge(d,fat).stars<3);assert.equal(starsOf(p,999),1)
 assert.deepEqual(views(2,[1,2,0,3]),{front:[1,3],side:[2,3]})
})
test('Một công trình đi đủ các bước rồi nhận tiền đúng một lần',()=>{
 const g=full(),c=ctx(t,{farm:24})
 act(g,{op:'start',source:'farm',size:0},c)
 assert.equal(g.bag[0],197);assert.equal(pending(g,{farm:24},'farm'),0)
 const id=g.sites[0].id
 assert.throws(()=>act(g,{op:'draw',id},c));assert.throws(()=>act(g,{op:'hand',id},c))
 const later=ctx(t+span(g,0))
 act(g,{op:'draw',id},later);assert.throws(()=>act(g,{op:'draw',id},later))
 act(g,{op:'plan',cells:plan(g.sites[0].draft).best},later)
 assert.equal(phase(g.sites[0],later.now),'trim');assert.throws(()=>act(g,{op:'hand',id},later))
 const end=ctx(later.now+span(g,0)),have=g.coins,got=fee(g,g.sites[0],3)
 act(g,{op:'hand',id},end);assert.equal(g.coins,have+got);assert.equal(g.built,1);assert.equal(g.album.farm0,3)
 assert.throws(()=>act(g,{op:'hand',id},end))
})
test('Ví rỗng, kho rỗng vẫn có việc ở khu phố',()=>{
 const g=fresh(1,t);g.bag=[0,0,0,0,0]
 act(g,{op:'start',source:'home',size:0},ctx())
 assert.ok(fee(g,g.sites[0],1)>0);assert.throws(()=>act(g,{op:'start',source:'home',size:1},ctx()))
 assert.throws(()=>act(g,{op:'start',source:'farm',size:0},ctx()))
})
test('Mua vật liệu: giá dao động gần giá gốc, kho có hạn, mối quen rẻ hơn',()=>{
 const g=fresh(1,t);g.coins=1000
 for(let k=0;k<5;k++)for(let n=0;n<50;n++)assert.ok(Math.abs(price(k,t+n*10*minute)-mats[k][2])<=2)
 const c=cost(g,0,10,t);act(g,{op:'buy',k:0,count:10},ctx());assert.equal(g.coins,1000-c);assert.equal(g.bag[0],20)
 for(const d of [{k:0,count:room(g)},{k:9,count:1},{k:0,count:-1},{k:0,count:1.5},{k:'length',count:1}])assert.throws(()=>act(g,{op:'buy',...d},ctx()))
 const broke=fresh(1,t);broke.coins=0
 assert.throws(()=>act(broke,{op:'buy',k:0,count:5},ctx()),/Ví chung chưa đủ xu/)
 assert.equal(broke.bag[0],10)
 const tight=fresh(1,t);tight.coins=1000
 assert.throws(()=>act(tight,{op:'buy',k:0,count:room(tight)},ctx()))
 assert.equal(tight.coins,1000);assert.equal(tight.bag[0],10)
 g.up.deal=3;assert.ok(cost(g,0,10,t)<c)
})
test('Làm ba sao luôn có lãi kể cả khi vật liệu đắt nhất, không có cách kiếm tiền vô hạn',()=>{
 const g=fresh(1,t)
 for(const source of Object.keys(sources))for(let size=0;size<3;size++){
  const used=need(source,size),max=sum(used.map((n,k)=>n*(mats[k][2]+2))),gain=fee(g,{source,size,used},3)-max
  assert.ok(gain>0,source+size+' '+gain);assert.ok(fee(g,{source,size,used},3,true)-worth(used)<=sizes[size][4]*1.25+worth(used)*.1+1)
 }
})
test('Gói thầu, số công trường và đồng hồ nhanh tay',()=>{
 const g=full(),o=g.orders[0];assert.throws(()=>act(g,{op:'order',order:g.orders[1].seed},ctx()))
 act(g,{op:'order',order:o.seed},ctx());assert.deepEqual(g.sites[0].used,tenderNeed(o));assert.notEqual(g.orders[0].seed,o.seed)
 act(g,{op:'start',source:'home',size:0},ctx());assert.throws(()=>act(g,{op:'start',source:'home',size:0},ctx()),/bận/)
 act(g,{op:'skip',order:g.orders[0].seed},{...ctx(),seed:5});assert.throws(()=>act(g,{op:'skip',order:g.orders[0].seed},ctx()))
 const s=g.sites[1],at=s.until;act(g,{op:'draw',id:s.id,fast:true},ctx(at))
 const p=plan(s.draft);act(g,{op:'plan',cells:p.best},ctx(at+limit(p)+9000));assert.equal(s.fast,false)
})
test('Mở rộng cơ sở cần đủ cấp, đủ vật liệu và dừng ở tầng ba',()=>{
 const g=full()
 for(const k of Object.keys(wings)){assert.equal(wings[k][2].length,5);assert.ok(worth(wingNeed(k,0))>=80&&worth(wingNeed(k,0))<=150,k+worth(wingNeed(k,0)))}
 assert.equal(raise(g,'farm',0),1);assert.equal(g.bag[0],194);assert.throws(()=>raise(g,'farm',1),/cấp 3/)
 g.xp=400;assert.equal(level(g),5);raise(g,'farm',1);raise(g,'farm',2);assert.throws(()=>raise(g,'farm',3))
 for(const op of ['x','constructor',undefined])assert.throws(()=>act(g,{op},ctx()))
 assert.throws(()=>act(g,{op:'upgrade',key:'toString'},ctx()))
})
