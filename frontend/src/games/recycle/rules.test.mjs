import test from 'node:test'
import assert from 'node:assert/strict'
import {bins,hazard,trash,sources,recipes,gives,garden,greens,firstGreen,wares,level,fresh,tally,pending,load,answer,limit,judge,act,most,room,held,machines,trend,shopPrice,take,waiting} from './rules.mjs'

const now=1800000000000,env={now,seed:7,pop:50,counts:{}}
const right=job=>load(job).map(answer)
const start=(xp=0)=>Object.assign(fresh(5),{xp,coins:5000})

test('Danh mục khớp nhau: thùng, công thức, hàng xanh, quà cho chuỗi',()=>{
 assert.equal(recipes.length,greens.length)
 assert.equal(wares.length,firstGreen+greens.length)
 for(const [name,parts] of trash){assert.ok(name);assert.ok(parts.length<3&&parts.every(k=>bins[k]))}
 for(const [raw] of recipes)for(const [k] of raw)assert.notEqual(k,hazard)
 for(const v of Object.values(gives))assert.ok(greens[v[2]])
 recipes.forEach(([raw,,lv])=>raw.forEach(([k])=>assert.ok(bins[k][4]<=lv)))
})
test('Mỗi chuyến cố định theo mã số, chỉ có rác thuộc thùng đã mở',()=>{
 for(const source of Object.keys(sources))for(const lv of [1,2,3,6,20])for(let seed=1;seed<40;seed++){
  const job={seed,lv,source},list=load(job)
  assert.ok(list.length>=10&&list.length<=18)
  for(const v of list){
   assert.ok(trash[v.i],source+lv)
   assert.ok(trash[v.i][1].every(k=>bins[k][4]<=lv))
   if(v.dirty)assert.ok(trash[v.i][2])
   assert.match(answer(v),/^w?s?[0-6]{1,2}$/)
  }
 }
 assert.deepEqual(load({seed:9,lv:3,source:'home'}),load({seed:9,lv:3,source:'home'}))
})
test('Chấm đúng, sai và chặn bài gửi hỏng',()=>{
 const job={seed:3,lv:4,source:'home'},ok=right(job),r=judge(job,ok)
 assert.equal(r.stars,3);assert.equal(r.good,ok.length)
 const wrong=ok.map(()=>'0');assert.ok(judge(job,wrong).stars<3)
 for(const bad of [null,[],ok.slice(1),[...ok,'0'],ok.map(()=>7),ok.map(()=>'9'),ok.map(()=>'x0')])assert.throws(()=>judge(job,bad))
})
test('Gom rác, phân loại, nhận tiền và nguyên liệu một lần',()=>{
 const g=start(),coins=g.coins,raw=g.raw.reduce((a,b)=>a+b)
 act(g,{op:'pick',source:'home'},env)
 assert.throws(()=>act(g,{op:'pick',source:'home'},env),/đang dở/)
 act(g,{op:'sort',moves:right(g.job)},env)
 assert.ok(g.coins>coins&&g.raw.reduce((a,b)=>a+b)>raw&&g.leaf>=10&&g.loads===1)
 assert.throws(()=>act(g,{op:'sort',moves:[]},env))
 assert.ok(g.raw.every(Number.isInteger)&&g.raw.length===6)
})
test('Nhanh tay chỉ thưởng khi kịp giờ máy chủ',()=>{
 const pay=late=>{const g=start();act(g,{op:'pick',source:'home',fast:true},env);const before=g.coins;act(g,{op:'sort',moves:right(g.job)},{...env,now:now+(late?limit(g.job)+9000:1000)});return g.coins-before}
 assert.ok(pay(false)>pay(true))
})
test('Rác tới từ việc thật, có trần, trả chuyến thì rác còn nguyên',()=>{
 const g=start(),counts=tally({factory:{made:9}},now)
 assert.equal(pending(g,counts,'factory'),2)
 assert.equal(pending(g,counts,'farm'),0)
 assert.throws(()=>act(g,{op:'pick',source:'farm'},{...env,counts}),/chưa có rác/)
 act(g,{op:'pick',source:'factory'},{...env,counts});assert.equal(pending(g,counts,'factory'),1)
 act(g,{op:'drop'},{...env,counts});assert.equal(pending(g,counts,'factory'),2)
 const many=tally({factory:{made:9000}},now)
 assert.equal(pending(g,many,'factory'),waiting(g))
 act(g,{op:'pick',source:'factory'},{...env,counts:many});assert.equal(pending(g,many,'factory'),waiting(g)-1)
 act(g,{op:'drop'},{...env,counts:many});assert.equal(pending(g,many,'factory'),waiting(g))
 for(const source of ['constructor',null,'x'])assert.throws(()=>act(g,{op:'pick',source},env))
 assert.equal(tally({town:{tick:5,at:now-3*60000}},now).town,8)
})
test('Máy chạy, chờ đủ giờ mới lấy, kho không tràn',()=>{
 const g=start(500)
 g.raw=[40,40,40,40,40,40]
 assert.equal(most(g,0),10)
 act(g,{op:'run',k:0,count:3},env)
 assert.equal(g.raw[0],28)
 assert.throws(()=>act(g,{op:'run',k:1,count:1},env),/đang chạy/)
 const id=g.lines[0].id
 assert.throws(()=>act(g,{op:'gather',id},env),/chưa làm xong/)
 act(g,{op:'gather',id},{...env,now:now+91000})
 assert.equal(g.bag[firstGreen],3);assert.equal(g.lines.length,0)
 act(g,{op:'upgrade',key:'press'},env);assert.equal(machines(g),2)
 g.bag[firstGreen]=room(g);assert.ok(held(g)>=room(g))
 assert.throws(()=>act(g,{op:'run',k:0,count:1},env),/đủ chỗ/)
 for(const d of [{k:9,count:1},{k:0,count:11},{k:0,count:-1},{k:'0',count:1}])assert.throws(()=>act(g,{op:'run',...d},env))
 assert.throws(()=>act(start(),{op:'run',k:5,count:1},env),/mở khóa/)
})
test('Bán, giao đơn, đổi đơn, vườn xanh và nâng cấp',()=>{
 const g=start(500),c=g.coins
 g.bag=g.bag.map((_,i)=>i>=firstGreen?30:0)
 act(g,{op:'sell',k:0,count:2},env)
 assert.equal(g.coins,c+2*shopPrice(0,now));assert.ok(shopPrice(trend(now),now)>greens[trend(now)][2])
 const o=g.orders[0];act(g,{op:'order',order:o.seed},env);assert.equal(g.coins,c+2*shopPrice(0,now)+o.pay);assert.notEqual(g.orders[0],o)
 act(g,{op:'skip',order:g.orders[1].seed},env)
 assert.throws(()=>act(g,{op:'skip',order:g.orders[1].seed},env),/Chờ/)
 assert.throws(()=>act(g,{op:'plant',k:0},env),/điểm xanh/)
 g.leaf=garden[0][2];act(g,{op:'plant',k:0},env);assert.equal(g.leaf,0)
 assert.throws(()=>act(g,{op:'plant',k:0},env))
 g.coins=0;assert.throws(()=>act(g,{op:'upgrade',key:'motor'},env),/chưa đủ xu/)
 assert.throws(()=>act(g,{op:'upgrade',key:'constructor'},env));assert.throws(()=>act(g,{op:'boom'},env))
 assert.throws(()=>take(g,1,1));assert.throws(()=>take(g,firstGreen,99))
})
test('Ví rỗng vẫn chơi được và lên cấp',()=>{
 const g=fresh(1)
 for(let n=0;n<30;n++){act(g,{op:'pick',source:'home'},env);act(g,{op:'sort',moves:right(g.job)},env)}
 assert.ok(level(g)>=3);assert.ok(g.coins>300);assert.equal(JSON.parse(JSON.stringify(g)).loads,30)
})
