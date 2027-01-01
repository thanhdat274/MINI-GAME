const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {pattern,advise,undone,firstWare,clothes}=require('../../../frontend/src/games/tailor/rules.mjs')
const {shelfId}=require('../../../frontend/src/games/farm/supply.mjs')
const {deck,needs,quote}=require('../../../frontend/src/games/port/rules.mjs')
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let now=10000
 function call(game,op='sync',data={},status=200,id='A'){
  const api=require('../'+game+'/'+game)(db,()=>now)
  let r
  api(op,data,id,(v,s=200)=>{assert.equal(s,status,v.error);r=v})
  return r
 }
 const edit=(table,path,value)=>db.prepare(`UPDATE ${table} SET data=json_set(data,?,?) WHERE owner='A'`).run(path,value)
 // Chuẩn bị tủ đồ có sẵn n món mỗi loại.
 const stock=n=>clothes.forEach((_,k)=>edit('tailors',`$.bag[${firstWare+k}]`,n))
 return {db,call,edit,stock,wait:(n=30000)=>now+=n}
}
function strokes(edges){
 const list=[]
 while(undone(edges,list).size){
  const {from,to}=advise(edges,list)
  if(list.at(-1)?.at(-1)!==from)list.push([from])
  list.at(-1).push(to)
 }
 return list
}
test('May cho khách, tiền vào ví chung đúng một lần',t=>{
 const {call}=setup(t)
 const before=call('farm').farm.coins
 let g=call('tailor').g
 assert.equal(g.coins,before)
 g=call('tailor','cut',{rev:0,order:g.orders[0].seed,color:0,trim:0}).g
 const line=strokes(pattern(g.job).edges)
 call('tailor','sew',{rev:1,strokes:line.slice(1).concat([[0,1]])},400)
 const after=call('tailor','sew',{rev:1,strokes:line}).g
 assert.ok(after.coins>before)
 call('tailor','sew',{rev:1,strokes:line},409)
 call('tailor','sew',{rev:2,strokes:line},400)
 assert.equal(call('farm').farm.coins,after.coins)
 for(const k of ['port','freight'])assert.equal(call(k).g.coins,after.coins)
 assert.equal(call('tailor','sync',{},200,'B').g.coins,0)
})
test('Nhập nguyên liệu từ trại, nhà máy, cảng và không lấy hàng người khác',t=>{
 const {call,edit}=setup(t)
 for(const k of ['farm','factory','port','tailor'])call(k)
 edit('farms','$.bag[9]',2);edit('factories','$.bag[16]',3);edit('ports','$.bag[13]',1)
 const wool={source:'farm',i:9,count:1,rev:0}
 call('tailor','import',wool,400,'B')
 for(const bad of [{count:3},{count:-1},{source:'town'},{source:'constructor'},{i:4},{i:null}])call('tailor','import',{...wool,...bad},400)
 assert.equal(call('farm').farm.bag[9],2)
 assert.equal(call('tailor','import',wool).g.wool,22)
 call('tailor','import',wool,409)
 assert.equal(call('tailor','import',{source:'factory',i:16,count:3,rev:1}).g.starch,12)
 assert.equal(call('tailor','import',{source:'port',i:13,count:1,rev:2}).g.dye[6],16)
 assert.equal(call('farm').farm.bag[9],1)
 assert.equal(call('factory').g.bag[16],0)
 assert.equal(call('port').g.bag[13],0)
})
test('Gửi quần áo tới siêu thị, cảng, thị trấn',t=>{
 const {call,stock}=setup(t)
 call('tailor');stock(5)
 const i=firstWare
 call('tailor','send',{target:'port',i,count:2,rev:0},400)
 call('tailor','send',{target:'bistro',i,count:2,rev:0},400)
 call('tailor','send',{target:'market',i:9,count:1,rev:0},400)
 // Gửi lần đầu mở siêu thị, vốn 140 xu vào ví.
 assert.equal(call('tailor','send',{target:'market',i,count:2,rev:0}).g.coins,140)
 const m=call('market').g
 assert.equal(m.inventory[shelfId[i]].back,2);assert.equal(m.inventory[shelfId[i]].fromTailor,2)
 call('market','stock',{rev:m.rev,i:shelfId[i]})
 call('port');const city=call('town').g
 assert.equal(call('tailor','send',{target:'port',i,count:2,rev:1}).bags.port[i],2)
 call('tailor','send',{target:'town',i,count:1,rev:2})
 const now=call('town').g
 assert.equal(now.goods,city.goods+12);assert.equal(now.delivered,1)
 call('tailor','send',{target:'town',i,count:1,rev:3},400)
})
test('Tàu chở được quần áo, cảng chuyển nguyên liệu về xưởng',t=>{
 const {db,call,edit}=setup(t)
 call('port');call('tailor')
 for(let k=0;k<30;k++)edit('ports',`$.bag[${k}]`,k===firstWare||k===9?20:0)
 const ship=call('port','dock',{i:0,rev:0}).g.ships[0],plan=deck(ship)
 const load=plan.solution.map((v,k)=>k?v:{...v,item:firstWare}),used=needs(plan,load)[firstWare]
 assert.ok(quote(ship,load).pay>quote(ship,plan.solution).pay)
 assert.equal(call('port','sail',{id:ship.id,load,rev:1}).g.bag[firstWare],20-used)
 call('port','transfer',{target:'tailor',i:9,count:2,rev:2})
 call('port','transfer',{target:'tailor',i:firstWare,count:1,rev:3},400)
 call('port','transfer',{target:'bistro',i:firstWare,count:1,rev:3},400)
 assert.equal(call('tailor').g.wool,42)
 assert.equal(JSON.parse(db.prepare('SELECT data FROM ports').get().data).bag[9],18)
})
test('Xe tải chở len tới xưởng và chở quần áo đi',t=>{
 const {call,edit,stock,wait}=setup(t)
 call('farm');edit('farms','$.bag[9]',1)
 const to={source:'farm',target:'tailor',i:9,count:1,path:[5,0,1,2]}
 call('freight')
 call('freight','dispatch',{...to,rev:0},400)
 call('tailor')
 call('freight','dispatch',{...to,i:4,rev:0},400)
 call('freight','dispatch',{...to,rev:0});wait()
 call('freight','finish',{rev:1})
 assert.equal(call('tailor').g.wool,22);assert.equal(call('farm').farm.bag[9],0)
 stock(3);call('port')
 const out={source:'tailor',target:'harbor',i:firstWare,count:2,path:[5,6,7,8,9]}
 call('freight','dispatch',{...out,target:'bistro',path:[5,0,1,2,3,4],rev:2},400)
 assert.equal(call('freight','dispatch',{...out,rev:2}).closet[firstWare],1)
 call('freight','cancel',{rev:3})
 assert.equal(call('tailor').g.bag[firstWare],3)
 call('freight','dispatch',{...out,rev:4});wait(60000)
 call('freight','finish',{rev:5})
 assert.equal(call('port').g.bag[firstWare],2)
 call('freight','dispatch',{...out,target:'market',count:1,path:[5,6,7,8,9,14],rev:6});wait(60000)
 call('freight','finish',{rev:7})
 assert.equal(call('market').g.inventory[shelfId[firstWare]].fromTailor,1)
})
test('Đồng phục có tác dụng thật ở bốn cơ sở',t=>{
 const {call,stock,wait}=setup(t)
 call('tailor');stock(20)
 call('tailor','uniform',{target:'freight',rev:0},400)
 for(const k of ['farm','factory','freight','bistro'])call(k)
 call('tailor','uniform',{target:'market',rev:0},400)
 const base=call('freight').g
 let rev=0
 for(const target of ['farm','factory','freight','bistro'])call('tailor','uniform',{target,rev:rev++})
 assert.deepEqual(call('tailor').wearing,{bistro:20,factory:10,freight:8,farm:5})
 const path=[5,0,1,2,3,4,9]
 const j=call('freight','dispatch',{target:'port',path,rev:base.rev+1}).g.job
 assert.equal(j.uniform,true);wait()
 assert.equal(call('freight','finish',{rev:base.rev+2}).g.uniform,7)
 const q=call('factory','produce',{i:3,recipe:7,count:1,rev:1}).g
 assert.equal(q.uniform,9)
 assert.equal(q.lines[3].queue[0].end-q.lines[3].queue[0].start,9000)
 for(let k=0;k<2;k++)call('tailor','uniform',{target:'farm',rev:rev++})
 call('tailor','uniform',{target:'farm',rev},400)
})
