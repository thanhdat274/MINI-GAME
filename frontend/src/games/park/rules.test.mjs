import test from 'node:test'
import assert from 'node:assert/strict'
import {modes,start,event,forecast,score,act,advance} from './rules.mjs'

test('Khởi tạo công viên và dự báo khách',()=>{
 const g=start(2,0,1000,1)
 assert.equal(modes.length,5)
 assert.ok(event(g)>=0)
 const p=g.parks[0]
 const fc=forecast(g,p)
 assert.ok(fc&&typeof fc==='object')
 assert.ok(score(p)>=0)
})

test('Xây công trình và qua ngày',()=>{
 const g=start(1,1,1000,1)
 assert.ok(g.parks[0].lots.length>0)
 advance(g,g.until+1000)
 assert.ok(g.day>=1)
})

test('Mỗi ngày chỉ nhận cứu trợ một lần',()=>{
 const g=start(1,0,1000,1),p=g.parks[0]
 p.cash=50
 const aid=()=>act(g,0,{op:'aid',match:g.match,day:g.day,rev:g.rev[0]})
 assert.ok(aid())
 assert.equal(p.cash,250)
 p.cash=50
 assert.equal(aid(),false)
 g.day++
 assert.ok(aid())
})

test('Mùa hợp công trình và khách đặc biệt thưởng thêm',async()=>{
 const {season,guest,guests}=await import('./rules.mjs')
 const plain=start(1,0,0,1),g=start(1,0,0,1,1)
 assert.equal(season(plain),-1);assert.equal(guest({...plain,day:2}),null)
 assert.deepEqual([1,6,11,16].map(day=>season({...g,day})),[1,2,3,0])
 for(const x of [plain,g])x.parks[0].lots[0]={id:4,lv:1,health:100}
 assert.ok(forecast(g,g.parks[0]).demand>forecast(plain,plain.parks[0]).demand)
 g.day=2
 const star=guest(g);assert.ok(guests.includes(star))
 assert.equal(forecast(g,g.parks[0]).gift,0)
 g.parks[0].lots[1]={id:star[2],lv:1,health:100};g.parks[0].lots[2]={id:0,lv:1,health:100}
 assert.equal(forecast(g,g.parks[0]).gift,star[3])
})
