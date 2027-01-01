import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,act,advance,decide,goal,medals,stages,stars,built,lossesOf,bestRoom,event,PER,HEARTS,VIPS,SLOTS} from './rules.mjs'
const play=(o,cap=6000)=>{const g=start(o);while(g.phase==='play'&&g.tick<cap)step(g);return g}
const until=(g,test,cap=4000)=>{while(!test()&&g.tick<cap)step(g);assert(test())}
test('một vòng khách: nhận phòng, gọi phục vụ, trả tiền, dọn phòng',()=>{
 const g=start({mode:6,seed:5}),h=g.hotels[0]
 until(g,()=>h.queue.length)
 const guest=h.queue[0]
 assert.equal(act(g,0,{op:'check',guest:guest.id,room:0}),'')
 assert(act(g,0,{op:'check',guest:guest.id,room:1}))
 const r=h.rooms[0]
 until(g,()=>r.guest.call!=null)
 assert.equal(act(g,0,{op:'work',room:0}),'');assert(act(g,0,{op:'work',room:0}))
 until(g,()=>r.state==='pay')
 const cash=h.cash
 assert.equal(act(g,0,{op:'work',room:0}),'');assert(h.cash>cash);assert.equal(r.state,'dirty')
 assert.equal(act(g,0,{op:'work',room:0}),'')
 until(g,()=>r.state==='free')
 assert.equal(h.served,1)
})
test('khách bỏ về và yêu cầu bị bỏ lỡ đều tính lượt lỡ',()=>{
 const g=start({mode:6,seed:5}),h=g.hotels[0]
 until(g,()=>h.lost===1);assert(h.rep<10)
 act(g,0,{op:'check',guest:h.queue[0].id,room:0})
 until(g,()=>h.missed===1)
})
test('mở rộng: trừ đúng tiền, chặn thiếu tiền, sai chỗ và vượt cấp',()=>{
 const g=start({mode:6,seed:2}),h=g.hotels[0]
 h.cash=5000
 assert(act(g,0,{op:'build',room:9}));assert.equal(act(g,0,{op:'build',room:4}),'');assert.equal(h.cash,5000-78)
 assert.equal(act(g,0,{op:'up',room:0}),'');assert.equal(act(g,0,{op:'up',room:0}),'');assert(act(g,0,{op:'up',room:0}))
 for(let k=0;k<3;k++)assert.equal(act(g,0,{op:'hire',item:1}),'')
 assert(act(g,0,{op:'hire',item:1}))
 h.cash=0
 for(const d of [{op:'build',room:5},{op:'up',room:1},{op:'extra',item:0},{op:'hire',item:0}])assert(act(g,0,d))
 for(const d of [{},{op:'check'},{op:'work',room:-1},{op:'work',room:'0'},{op:'work',room:99},{op:'hire',item:'length'},{op:'build',room:null},{op:'invite'}])assert(act(g,0,d))
 assert.equal(h.cash,0)
})
test('mọi màn Khởi nghiệp đều qua được và chấm sao theo lượt lỡ',()=>{
 stages.forEach((_,stage)=>{
  let won=0
  for(let k=1;k<=12;k++){const g=play({mode:0,stage,bots:[0],pace:5,seed:k*7919});if(g.winner===0){won++;assert(medals(g)>0)}}
  assert(won>=8,'màn '+(stage+1)+' chỉ thắng '+won+'/12')
 })
})
test('cùng hạt giống thì máy chủ và trình duyệt ra cùng kết quả, dù tính một lần hay từng nhịp',()=>{
 const a=start({mode:4,bots:[0,1,2,3],seed:77}),b=JSON.parse(JSON.stringify(a))
 for(let now=2500;now<=52500;now+=250)advance(a,now)
 advance(b,52500)
 assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)))
})
test('kết thúc: sinh tồn hết 5 lượt, đấu theo doanh thu, VIP đủ 6, đoàn đủ khách',()=>{
 let g=play({mode:2,seed:9});assert.equal(g.winner,99);assert(lossesOf(g.hotels[0])>=HEARTS)
 g=play({mode:1,seed:9});assert.equal(g.winner,1);assert.equal(g.tick,240*PER)
 g=play({mode:3,bots:[0,1,2,3],seed:9});assert.equal(g.hotels.length,2);assert.equal(g.hotels[g.winner].earned,Math.max(...g.hotels.map(h=>h.earned)))
 g=play({mode:4,bots:[0,1,2,3],seed:9});assert(g.hotels[g.winner].vip>=VIPS||g.tick>=g.limit)
 for(const group of [0,1]){g=play({mode:5,group,bots:[0],pace:3,seed:9});assert.equal(g.winner,0);assert(goal(g)[0]>=g.need)}
})
test('tự do chơi lâu vẫn chạy, xây kín tòa nhà',()=>{
 const g=start({mode:6,bots:[0],pace:3,seed:4})
 while(g.tick<9000)step(g)
 assert.equal(g.phase,'play');assert.equal(built(g.hotels[0]),SLOTS);assert.equal(stars(g.hotels[0]),5)
})
test('mùa: Tự do đổi mùa, có khách đặc biệt, đủ sáu sự kiện; ván không mùa giữ như cũ',async()=>{
 const {season,seasons,types}=await import('./rules.mjs')
 const g=start({mode:6,bots:[0],pace:3,seed:11}),seen=new Set(),when=new Set(),ev=new Set()
 while(g.tick<4*PER*130){step(g);for(const q of g.hotels[0].queue)seen.add(q.type);when.add(season(g));ev.add(event(g))}
 assert.equal(when.size,seasons.length);assert(seen.has(5)&&seen.has(6)&&types.length===7);assert(ev.has(4)&&ev.has(5))
 assert.equal(season(start({mode:2})),-1);assert.equal(season(start({mode:0,stage:3})),-1)
 const won=[0,1,2,3].map(s=>{const r=play({mode:5,season:s,bots:[0],pace:3,seed:9});return r.winner})
 assert.deepEqual(won,[0,0,0,0])
})
