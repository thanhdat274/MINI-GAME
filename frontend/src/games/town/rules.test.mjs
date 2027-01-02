import test from 'node:test'
import assert from 'node:assert/strict'
import {addMissing,fresh,stats,act,advance,upgrade,drive,tile,spot,around,area,zones,worth,minute,festival,zone,center,businesses} from './rules.mjs'

const old=()=>{
 const land={}
 for(let k=0;k<7;k++)land[11*k+3]=land[33+k]='road'
 for(const [x,y,b] of [[2,1,'farm'],[4,0,'factory'],[5,2,'market'],[5,4,'bistro'],[0,4,'freight'],[2,5,'house'],[4,5,'house'],[1,2,'park'],[6,4,'port'],[2,0,'tailor']])land[11*y+x]=b
 return {name:'A',n:7,land,pop:8,coins:180,rev:5,tick:0,at:0,food:18,goods:10,rate:1,tax:3,rent:2,events:0,delivered:4}
}
test('Giữ đường thông, chỗ ở và các cơ sở ban đầu',()=>{
 const g=fresh('A',0)
 for(const p of [tile(2,1),tile(4,5),center,tile(4,3)])assert.throws(()=>act(g,{op:'remove',p}))
 assert.throws(()=>act(g,{op:'build',kind:'park',p:0}))
 act(g,{op:'move',from:tile(2,1),p:tile(2,4)})
 assert.equal(g.land[tile(2,4)],'farm')
 assert.equal(g.coins,180)
 act(g,{op:'build',kind:'school',p:tile(2,1)})
 assert.equal(stats(g).jobs,72)
 assert.throws(()=>act(g,{op:'expand'}))
})
test('Thị trấn cũ giữ nguyên công trình, tiền và dân khi đổi cách đánh số ô',()=>{
 const g=old()
 advance(g,10)
 assert.equal(g.v,2)
 assert.equal(g.rev,6)
 assert.deepEqual([g.coins,g.pop,g.tax,g.rent,g.food],[180,8,3,2,18])
 for(const [x,y,b] of [[2,1,'farm'],[6,4,'port'],[3,6,'road'],[4,5,'house']])assert.equal(g.land[tile(x,y)],b)
 assert.equal(Object.keys(g.land).length,23)
 assert.equal(upgrade(g),false)
 act(g,{op:'build',kind:'park',p:tile(2,4)})
})
test('Thị trấn cũ được thêm cảng, xưởng may, nhà máy tái chế, năng lượng, xây dựng, gara, sân bay và nội thất vào ô trống sát đường',()=>{
 const g=fresh('A',0)
 delete g.land[tile(2,5)];delete g.land[tile(2,0)];delete g.land[tile(0,2)];delete g.land[tile(2,2)];delete g.land[tile(4,0)];delete g.land[tile(0,4)];delete g.land[tile(2,6)];delete g.land[tile(6,2)]
 assert.ok(addMissing(g))
 assert.ok(['port','tailor','recycle','energy','build','garage','airport','furniture'].every(k=>Object.values(g.land).includes(k)))
 assert.equal(addMissing(g),false)
 act(g,{op:'build',kind:'park',p:tile(2,0)})
})
test('Lễ hội, giới hạn 8 giờ và mở đất tới 15×15',()=>{
 const g=fresh('A',0)
 advance(g,minute*9)
 assert.ok(festival(g.tick))
 const tax=g.tax
 advance(g,minute*10)
 assert.equal(g.tax-tax,Math.ceil(Math.min(12,g.pop)/4)*2)
 advance(g,minute*1000)
 assert.equal(g.events,49)
 assert.equal(advance(g,minute*1000),false)
 act(g,{op:'collect'})
 g.coins=9999
 for(const n of [9,11,13,15]){act(g,{op:'expand'});assert.equal(g.n,n)}
 assert.equal(g.coins,9999-240-640-1400-2800)
 assert.throws(()=>act(g,{op:'expand'}))
 for(let x=7;x<15;x++)act(g,{op:'build',kind:'road',p:tile(x,3)})
 act(g,{op:'build',kind:'house',p:tile(14,2)})
 assert.deepEqual(spot(tile(14,2)),[14,2])
 assert.deepEqual(around(tile(14,3),15).sort((a,b)=>a-b),[tile(14,2),tile(13,3),tile(14,4)])
 assert.deepEqual([8,15,40,90].map(zone),[0,1,2,3])
})
test('Nâng nhà cấp 4 lên biệt thự, dời nhà giữ cấp, dỡ nhà mất cấp',()=>{
 const g=fresh('A',0),p=tile(4,5),to=tile(5,2)
 g.coins=1000;g.pop=6
 const before=worth(g)
 act(g,{op:'improve',p});act(g,{op:'improve',p})
 assert.throws(()=>act(g,{op:'improve',p}),/cao nhất/)
 assert.throws(()=>act(g,{op:'improve',p:to}),/nhà ở/)
 assert.equal(g.coins,800)
 assert.deepEqual([stats(g).cap,stats(g).luxury,worth(g)-before],[22,2,200])
 act(g,{op:'move',from:p,p:tile(2,4)})
 assert.equal(stats(g).cap,22)
 act(g,{op:'remove',p:tile(2,4)})
 assert.throws(()=>act(g,{op:'remove',p:tile(5,4)}))
 assert.deepEqual(g.lv,{})
 g.coins=10
 assert.throws(()=>act(g,{op:'improve',p:tile(5,4)}),/chưa đủ xu/)
})
test('Xây đúng khu và trang trí làm cư dân vui hơn',()=>{
 const g=fresh('A',0)
 assert.equal(stats(g).order,6)
 delete g.land[tile(6,2)]
 act(g,{op:'move',from:tile(2,1),p:tile(4,2)});act(g,{op:'move',from:tile(2,2),p:tile(6,2)})
 assert.equal(stats(g).order,5)
 const before=stats(g).happy
 act(g,{op:'build',kind:'fountain',p:tile(2,4)})
 assert.equal(stats(g).happy,before+4)
 assert.equal(stats(g).order,5)
 assert.deepEqual(zones.map((_,k)=>area([tile(0,0),tile(5,0),tile(0,5),tile(5,5)][k])),[0,1,2,3])
})
test('Mục tiêu tiết kiệm được kiểm tra',()=>{
 const g=fresh('A',0)
 for(const amount of [5,1.5,'900',null,1e9])assert.throws(()=>act(g,{op:'goal',amount}))
 act(g,{op:'goal',title:' Biệt thự ven sông dành cho cả nhà mình ',amount:5000})
 assert.deepEqual(g.goal,{name:'Biệt thự ven sông dành c',amount:5000})
 act(g,{op:'goal',amount:0})
 assert.equal(g.goal,undefined)
})
test('Xe chỉ chạy trên đường và luôn tới được mọi cơ sở',()=>{
 const g=fresh('A',0),find=k=>Number(Object.keys(g.land).find(p=>g.land[p]===k))
 for(const a of Object.keys(businesses))for(const b of Object.keys(businesses)){
  const path=drive(g.land,g.n,find(a),find(b))
  assert.equal(path[0],find(a));assert.equal(path.at(-1),find(b))
  assert.ok(path.slice(1,-1).every(p=>g.land[p]==='road'))
  path.slice(1).forEach((p,k)=>assert.ok(around(p,g.n).includes(path[k])))
 }
 assert.equal(drive(g.land,g.n,find('farm'),0),null)
})
