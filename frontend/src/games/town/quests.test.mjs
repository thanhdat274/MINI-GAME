import test from 'node:test'
import assert from 'node:assert/strict'
import {open,view,act} from './quests.mjs'
import {held} from './stores.mjs'
import {chapters,events,goals} from './tales.mjs'
import {fresh as town,act as build,stats,tile} from './rules.mjs'
import {fresh as farm,day,season,play} from '../farm/rules.mjs'
import {fresh as factory,advance,formulas,act as mill} from '../factory/rules.mjs'
import {fresh as tailor} from '../tailor/rules.mjs'
import {fresh as recycle} from '../recycle/rules.mjs'
import {fresh as energy} from '../energy/rules.mjs'
import {fresh as crews} from '../build/rules.mjs'
import {fresh as garage} from '../garage/rules.mjs'
import {fresh as airport} from '../airport/rules.mjs'
import {fresh as furniture} from '../furniture/rules.mjs'

const t0=1_800_000_000_000,DAY=86400000
const make=()=>({farm:farm('A'),factory:factory('A'),freight:null,bistro:null,market:null,port:null,tailor:tailor(9),recycle:recycle(5),energy:energy(5,t0),build:crews(5,t0),garage:garage(5,t0),airport:airport(5,t0),furniture:furniture(5,t0),town:town('A',t0)})
const half=()=>.5
// Đặt sẵn số đã làm cho mọi cơ sở.
function done(s,n){
 s.farm.got={0:n};s.factory.got={18:n,16:n};s.freight={done:n};s.bistro={served:n};s.market={customers:n};s.port={sent:n,bag:[]};s.tailor.sewn=n;s.recycle.loads=n;s.energy.lit=n;s.build.built=n;s.garage.fixed=n;s.airport.flown=n;s.furniture.crafted=n;s.town.delivered=n
}
test('Trại và nhà máy đếm món đã làm theo mã',()=>{
 const f=farm('A')
 play(f,'plant',0,0,t0,true);play(f,'harvest',0,undefined,t0+1e6,true)
 assert.deepEqual(f.got,{0:1})
 const g=factory('A')
 mill(g,{op:'produce',i:3,recipe:formulas.findIndex(r=>r.parts[0][0]===0),count:1},t0);advance(g,t0+1e6)
 assert.equal(Object.values(g.got)[0],1)
})
test('Lễ hội tính từ lúc mở, món hợp mùa gấp đôi, đổi khi sang tuần',()=>{
 const s=make()
 s.farm.got={0:500}
 open(s,t0,half)
 const k=season(t0),hot=view(s,t0).event.hot[0]
 assert.equal(view(s,t0).event.tasks[0].have,0)
 s.farm.got[hot]=(s.farm.got[hot]||0)+3
 assert.equal(view(s,t0).event.tasks[0].have,6)
 assert.throws(()=>act(s,{op:'claim',key:'farm'},t0),/chưa xong/)
 const ends=view(s,t0).event.ends
 assert.equal(day(ends),day(ends-1)+1)
 open(s,ends-1,half);assert.equal(s.town.quest.event.season,k)
 open(s,ends,half);assert.equal(s.town.quest.event.season,(k+1)%4)
 assert.equal(view(s,ends).event.tasks[0].have,0)
})
test('Xong mười ba việc thì mở hội, nhận quà một lần và đặt lên bản đồ',()=>{
 const s=make();open(s,t0,half);done(s,0);open(s,t0,half)
 assert.throws(()=>act(s,{op:'party'},t0),/mười ba nhiệm vụ/)
 done(s,100)
 const g=s.town,coins=g.coins
 for(const key of Object.keys(goals))act(s,{op:'claim',key},t0)
 assert.equal(g.coins,coins+780)
 assert.throws(()=>act(s,{op:'claim',key:'farm'},t0),/Đã nhận/)
 assert.throws(()=>act(s,{op:'claim',key:'constructor'},t0))
 g.food=g.goods=5
 assert.throws(()=>act(s,{op:'party'},t0),/suất/)
 g.food=g.goods=50
 const calm=stats(g).happy,prize=events[season(t0)][3]
 act(s,{op:'party'},t0)
 assert.equal(stats(g).happy,Math.min(100,calm+15))
 assert.deepEqual(g.gifts,[prize])
 assert.throws(()=>act(s,{op:'party'},t0),/Tuần này/)
 build(g,{op:'build',p:tile(2,4),kind:prize})
 assert.throws(()=>build(g,{op:'build',p:tile(4,2),kind:prize}),/đã đặt/)
 assert.throws(()=>build(g,{op:'build',p:tile(4,2),kind:'goldgate'}),/Chưa có/)
 act(s,{op:'wear',value:-1},t0);assert.equal(g.hat,-1)
 assert.throws(()=>act(s,{op:'wear',value:(season(t0)+1)%4},t0))
})
test('Chuỗi nhiệm vụ đi từng bước, xong sáu chương có cổng vàng rồi khó hơn',()=>{
 const s=make();open(s,t0,half)
 let total=0
 assert.throws(()=>act(s,{op:'step'},t0),/chưa xong/)
 for(const ch of chapters)for(const [key,n] of ch[3]){
  const v=view(s,t0).story
  assert.equal(v.key,key);assert.equal(v.goal,n);assert.equal(v.have,0)
  done(s,total+=100)
  act(s,{op:'step'},t0)
 }
 assert.ok(s.town.gifts.includes('goldgate'))
 assert.equal(view(s,t0).story.goal,16)
})
test('Mở trại sau khi có thị trấn thì hợp đồng xuất hiện ngay trong ngày',()=>{
 const s=make(),f=s.farm
 s.farm=s.factory=s.tailor=s.recycle=null
 open(s,t0,half);assert.equal(view(s,t0).deals.idle,true)
 s.farm=f;open(s,t0+1,half)
 const v=view(s,t0).deals
 assert.equal(v.idle,false);assert.equal(v.list.length,3)
})
test('Hợp đồng lấy hàng từ mọi kho, trả tiền khi đủ, hết hạn vẫn trả phần đã giao',()=>{
 const s=make();s.port={sent:0,bag:[]}
 open(s,t0,half)
 const q=s.town.quest.deals,g=s.town
 assert.equal(q.list.length,3)
 const list=q.list
 open(s,t0+1000,half);assert.equal(q.list,list)
 act(s,{op:'take',value:0},t0)
 assert.throws(()=>act(s,{op:'take',value:0},t0),/đang nhận/)
 assert.throws(()=>act(s,{op:'give'},t0),/chưa có/)
 const [[i,n],...rest]=q.on.items
 s.farm.bag[i]=1;s.port.bag[i]=n+4
 act(s,{op:'give'},t0)
 assert.equal(held(s,i),5);assert.equal(q.on.given[0],n)
 for(const [j,m] of rest)s.factory.bag[j]=m
 const coins=g.coins,pay=q.on.pay
 assert.match(act(s,{op:'give'},t0),/Hoàn thành/)
 assert.equal(g.coins,coins+pay);assert.equal(q.on,null)
 act(s,{op:'take',value:0},t0)
 s.farm.bag[q.on.items[0][0]]=1;act(s,{op:'give'},t0)
 const had=g.coins
 assert.match(open(s,t0+DAY,half),/hết hạn/)
 assert.ok(g.coins>had);assert.equal(q.on,null);assert.equal(q.list.length,3)
 for(const value of [-1,9,.5,'0'])assert.throws(()=>act(s,{op:'take',value},t0))
 assert.throws(()=>act(s,{op:'hack'},t0))
})
