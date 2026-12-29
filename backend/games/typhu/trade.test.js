const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {mapFor}=require('../../../frontend/src/games/typhu/city.mjs')
function setup(){
  const db=new DatabaseSync(':memory:')
  let now=10000000
  const api=require('./typhu')(db,()=>now)
  const seats=[]
  function call(i,action='state',data={}){
    let reply
    api(action,{name:'P'+i,code:seats[0]?.code,token:seats[i]?.token,...data},null,(r,status=200)=>reply={...r,status},'u'+i)
    return reply
  }
  seats.push(call(0,'create'))
  seats[1]=call(1,'join')
  seats.push(call(2,'join'))
  call(0,'start',{version:3})
  const change=fn=>{
    const r=JSON.parse(db.prepare('SELECT state FROM typhu_rooms').get().state)
    fn(r.game)
    db.prepare('UPDATE typhu_rooms SET state=?').run(JSON.stringify(r))
  }
  const [a,b,c]=mapFor(3).flatMap((t,i)=>t.type==='Đất'?[i]:[])
  change(g=>{g.land={[a]:{id:0,level:0},[b]:{id:0,level:0},[c]:{id:1,level:0}}})
  return {call,change,advance:ms=>now+=ms,a,b,c,offer:{op:'offer',to:1,give:[a,b],take:[c],cash:-90}}
}
test('Đổi hai lô, trả giá kèm xu, không lộ cho người ngoài, không thể nhận hai lần',()=>{
  const {call,offer,a,b,c}=setup()
  const first=call(0,'trade',offer).trades[0]
  assert.equal(call(2).trades.length,0)
  assert.equal(call(0,'trade',{op:'accept',id:first.id}).status,409)
  const next=call(1,'trade',{op:'offer',to:0,id:first.id,give:[c],take:[a,b],cash:50}).trades[0]
  assert.equal(call(1,'trade',{op:'accept',id:first.id}).status,409)
  const accept={op:'accept',id:next.id}
  const {game}=call(0,'trade',accept)
  assert.deepEqual([game.land[a].id,game.land[b].id,game.land[c].id],[1,1,0])
  assert.deepEqual(game.players.map(p=>p.cash),[1550,1450,1500])
  assert.equal(call(0,'trade',accept).status,409)
})
test('Hủy, hết hạn, thiếu tiền, lô trùng, sai chủ và nhà trong nhóm',()=>{
  const {call,offer,change,advance,a,b,c}=setup()
  for(const give of [[a,a],[c],[999]])assert.equal(call(0,'trade',{...offer,give}).status,409)
  const t=call(0,'trade',{...offer,take:[]}).trades[0]
  assert.equal(call(1,'trade',{op:'cancel',id:t.id}).trades.length,0)
  const id=call(0,'trade',offer).trades[0].id
  change(g=>g.players[1].cash=0)
  assert.equal(call(1,'trade',{op:'accept',id}).status,409)
  change(g=>{g.players[1].cash=500;g.land[b].level=1})
  assert.equal(call(0,'trade',{...offer,give:[a]}).status,409)
  // Đất thế chấp vẫn đổi được và giữ nguyên khoản thế chấp.
  change(g=>{g.land[b].level=0;g.land[a].loan=true})
  assert.equal(call(0,'trade',{...offer,id}).status,200)
  advance(121000)
  assert.equal(call(1).trades.length,0)
})
test('Đổi thẻ ra tù và phí 10% khi nhận đất đang thế chấp',()=>{
  const {call,change,a}=setup(),price=mapFor(3)[a].price
  const sell={op:'offer',to:1,give:[],take:[],cash:-40,card:1}
  assert.equal(call(0,'trade',sell).status,409)
  change(g=>{g.players[0].free=1})
  assert.equal(call(0,'trade',{...sell,card:2}).status,409)
  assert.equal(call(0,'trade',{...sell,card:.5}).status,409)
  const {id}=call(0,'trade',sell).trades[0]
  let {game}=call(1,'trade',{op:'accept',id})
  assert.deepEqual(game.players.map(p=>[p.cash,p.free]),[[1540,0],[1460,1],[1500,0]])
  const fee=Math.ceil(price/20)
  change(g=>{g.land[a].loan=true;g.players[1].cash=50+fee-1})
  const land={op:'offer',to:1,give:[a],take:[],cash:-50}
  assert.equal(call(0,'trade',land).status,409)
  change(g=>{g.players[1].cash=50+fee})
  const next=call(0,'trade',land).trades[0]
  game=call(1,'trade',{op:'accept',id:next.id}).game
  assert.deepEqual([game.land[a].id,game.land[a].loan,game.players[1].cash,game.players[0].cash],[1,true,0,1590])
  // Đổi nhiều hơn 1 thẻ ra tù hiển thị đúng số lượng trong nhật ký.
  change(g=>{g.players[0].free=2;g.players[1].cash=200})
  const two=call(0,'trade',{op:'offer',to:1,give:[],take:[],cash:-80,card:2}).trades[0]
  game=call(1,'trade',{op:'accept',id:two.id}).game
  assert.ok(game.log[0].msg.includes('2 thẻ ra tù'))
})
