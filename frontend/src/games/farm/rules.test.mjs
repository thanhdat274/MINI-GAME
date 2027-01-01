import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,play,level,land,price} from './rules.mjs'

test('Khởi tạo nông trại, gieo, tưới, thu hoạch và bán',()=>{
 const f=fresh('Lan')
 assert.equal(level(f),1)
 assert.ok(land(f)>0)
 assert.ok(price(f,0)>0)
 const now=1000000
 play(f,'plant',0,0,now,true)
 assert.equal(f.plots[0].seed,0)
 play(f,'water',0,0,now+100,true)
 assert.equal(f.plots[0].wet,true)
 f.plots[0].ready=now
 play(f,'harvest',0,0,now+1000,true)
 assert.ok(f.bag[0]>0)
 const coins=f.coins
 play(f,'sell',0,0,now+2000,true)
 assert.ok(f.coins>coins)
})

test('Mùa, sự kiện và đơn của khách đặc biệt',async()=>{
 const {orders,season,happening,happenings,seasons,day,products}=await import('./rules.mjs')
 const d=86400000,at=n=>1000*d+n*d
 assert.deepEqual([...new Set(Array.from({length:28},(_,i)=>season(at(i))))].sort(),[0,1,2,3])
 assert.equal(new Set(Array.from({length:7},(_,i)=>happening(at(i)))).size,happenings.length)
 for(let i=0;i<60;i++){
  const f=fresh('Lan'),now=at(i),list=orders(f,now).list
  for(const o of list){assert.equal(o.i<2,true);assert.ok(o.n>0&&o.coins>o.n*products[o.i][2])}
  assert.equal(price(f,seasons[season(now)][2][0],now)>=price(f,seasons[season(now)][2][0]),true)
  f.bag[list[0].i]=list[0].n
  const before=f.coins
  play(f,'order',0,0,now,true)
  assert.equal(f.coins,before+list[0].coins)
  assert.throws(()=>play(f,'order',0,0,now,true));assert.throws(()=>play(f,'order',1,0,now,false))
  assert.equal(orders(f,now+d).list.every(o=>!o.done),true)
 }
 const rain=[0,1,2,3,4,5,6].map(at).find(t=>happening(t)===2),f=fresh('Lan')
 play(f,'plant',0,0,rain,true);assert.equal(f.plots[0].wet,true)
})

test('Kho cũ, máy kéo, máy gặt và cây lâu năm',async()=>{
 const {upgrade,products}=await import('./rules.mjs')
 const f=fresh('An')
 f.bag=[0,0,0,0,0,0,1,2,3,4];f.pens.length=4;f.built.length=3
 upgrade(f)
 assert.equal(products[7][1],'Sữa')
 assert.equal(f.bag[7],2)
 assert.equal(f.bag[10],0)
 f.coins=5000
 const run=(op,i,t=0)=>play(f,op,i,null,t,true)
 run('build',3);run('build',4)
 run('tractor',6)
 assert.ok(f.plots.every(p=>p.seed===6))
 run('reap',0,61000)
 assert.equal(f.bag[10],4)
 run('tree',0);run('tree',0,120000)
 assert.throws(()=>run('tree',0,120000))
 run('tree',0,240000)
 assert.equal(f.bag[14],4)
})
test('Từ lúa mì đến hamburger, xe tải và xuất khẩu',()=>{
 const f=fresh('Lan')
 f.coins=5000;f.bag[10]=6;f.bag[7]=1;f.bag[2]=1;f.bag[12]=1;f.bag[0]=3
 let now=0
 const run=(op,i)=>play(f,op,i,null,now,true)
 for(const b of [5,6,7,9,10])run('build',b)
 for(const [r,b] of [[0,5],[2,6],[3,7],[4,6],[0,5],[2,6],[0,5],[2,6]]){
  run('make',r)
  assert.throws(()=>run('take',b))
  now+=61000;run('take',b)
 }
 assert.equal(f.bag[20],1)
 for(const b of [9,10]){
  const before=f.coins
  run('ship',b);assert.throws(()=>run('ship',b))
  now+=121000;run('ship',b)
  assert.ok(f.coins>before)
 }
})
