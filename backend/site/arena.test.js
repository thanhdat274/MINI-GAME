const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
function fixture(){
  const db=new DatabaseSync(':memory:')
  let offset=0
  const api=require('./arena')(db,()=>Date.now()+offset)
  const call=(name,action,body={})=>{
    let out
    api(action,{name,...body},null,(data,status=200)=>{out={...data,status}},'secret-'+name)
    return out
  }
  return {db,call,tick:()=>offset+=121000}
}
test('Giải Caro: kiểm tra lượt, chặn khán giả đánh thay, giữ bản ghi và trao sao bang',()=>{
  const {call,db}=fixture()
  const guild=call('An','found',{title:'Gió'}).guild
  for(const name of ['Bo','Chi','Dao']) call(name,'enlist',{code:guild.club})
  const {code}=call('An','create')
  for(const name of ['Bo','Chi','Dao'])call(name,'join',{code})
  assert.equal(call('Bo','start',{code}).status,409)
  assert.equal(call('An','start',{code}).games.length,2)
  const move=(name,table,index,ply)=>call(name,'move',{code,table,index,ply})
  assert.equal(move('Xem',0,0,0).status,403)
  assert.equal(move('An',0,0,1).status,403)
  const finish=(x,o,t)=>[0,15,1,16,2,17,3,18,4].forEach((index,i)=>{
    assert.equal(move(i%2?o:x,t,index,i).status,200)
  })
  finish('An','Bo',0)
  finish('Chi','Dao',1)
  finish('An','Chi',2)
  const end=call('Xem','view',{code})
  assert.equal(end.champion,0)
  assert.equal(end.games[2].moves.length,9)
  assert.ok(!JSON.stringify(end).includes('secret-'))
  assert.equal(call('Xem','say',{code,text:'👏'}).status,200)
  assert.equal(call('Xem','say',{code,text:'👏'}).status,429)
  assert.equal(call('An','say',{code,text:'custom'}).status,429)
  assert.equal(call('An','guild').guild.total,6)
  assert.equal(call('Xem','guild').ranking[0].games,6)
  assert.equal(call('Xem','guild').ranking[0].club,undefined)
  assert.ok(call('An','guild').guild.goals[0].done)
  assert.equal(db.prepare("SELECT count(*) n FROM site_stars WHERE mission LIKE 'club:%'").get().n,2)
})
test('Hết giờ không cộng điểm giả',()=>{
  const {call,tick,db}=fixture()
  const {code}=call('An','create')
  call('Bo','join',{code})
  call('An','start',{code})
  tick()
  assert.equal(call('Bo','view',{code}).champion,1)
  assert.equal(db.prepare('SELECT count(*) n FROM caro_scores').get().n,0)
})
test('Kết quả cục bộ không thể khai XP, online hoặc gửi hàng loạt',()=>{
  const db=new DatabaseSync(':memory:')
  const api=require('./results')(db)
  function finish(i,more){
    let status
    api('finish',{name:'An',game:'abcde123'+i,src:'stars',res:1,...more},null,(_,s=200)=>status=s,'cookie')
    return status
  }
  assert.equal(finish(0,{online:true,xp:500}),200)
  assert.equal(db.prepare('SELECT online FROM game_results').get().online,0)
  assert.equal(require('./plays')(db).xp('guest:cookie'),30)
  for(let n=0;n<30;n++)assert.equal(finish(n),200)
  assert.equal(finish(30),429)
  assert.equal(finish(1),200)
})

test('Quản lý bang, chuyển quyền, loại và chặn gia nhập lại',()=>{
  const {call}=fixture()
  const code=call('An','found',{title:'Mây'}).guild.club
  const bo=call('Bo','enlist',{code}).guild.players.find(p=>p.mine)
  assert.equal(call('Bo','rename',{title:'Mới'}).status,403)
  assert.equal(call('An','rename',{title:'Mới'}).guild.title,'Mới')
  const next=call('An','transfer',{slot:bo.slot})
  assert.equal(next.guild.players.find(p=>p.leader).name,'Bo')
  assert.equal(call('An','kick',{slot:bo.slot}).status,403)
  assert.equal(call('Bo','kick',{slot:next.guild.players.find(p=>p.mine).slot}).guild.players.length,1)
  assert.equal(call('An','enlist',{code}).status,403)
})

function duel(kind){
  const {call,db,tick}=fixture()
  const {code}=call('An','create',{kind})
  call('Bo','join',{code})
  assert.equal(call('An','start',{code}).status,200)
  const names=['An','Bo']
  const view=(seat=2)=>call(names[seat]||'Xem','view',{code})
  const move=(seat,ply,body)=>call(names[seat]||'Xem','move',{code,table:0,ply,...body})
  return {db,call,view,move,tick}
}
test('Cờ vua chiếu hết và xem lại đủ các thế cờ',()=>{
  const {view,move,db}=duel('chess')
  assert.equal(move(2,0,{from:53,to:45}).status,403)
  assert.equal(move(0,0,{from:53,to:20}).status,409)
  for(const [i,[from,to]] of [[53,45],[12,28],[54,38],[3,39]].entries())
    assert.equal(move(i%2,i,{from,to}).status,200)
  assert.equal(view().champion,1)
  assert.equal(view().games[0].boards.length,5)
  assert.equal(db.prepare("SELECT count(*) n FROM plays WHERE src='chess' AND online").get().n,2)
})
test('Cờ tướng từ chối sai luật, hiển thị bàn khán giả và xác định hết giờ',()=>{
  const {view,move,tick}=duel('xiangqi')
  assert.equal(move(0,0,{from:0,to:89}).status,409)
  for(let i=0;i<5;i++){
    const choice=view(i%2).games[0].legal[0]
    assert.equal(move(i%2,i,choice).status,200)
  }
  tick()
  assert.equal(view().champion,0)
  assert.equal(view().games[0].boards.length,6)
})
test('UNO chỉ cho thấy tay của mình, đồng bộ lượt, rút và phát lại công khai',()=>{
  const {move,view}=duel('prism')
  for(let i=0;i<600;i++){
    const v=view(),g=v.games[0]
    assert.equal(g.mine,undefined)
    assert.equal(g.state,undefined)
    assert.ok(!JSON.stringify(v).includes('"hand"'))
    if(v.champion!=null){assert.equal(i,g.moves.length);return}
    const f=g.moves.at(-1)||g.initial
    const m=view(f.turn).games[0].mine
    assert.equal(m.hand.length,f.counts[f.turn])
    const card=m.hand[m.playable.indexOf(true)]
    const action=m.chooseColor?'color':card?'play':'draw'
    const res=move(f.turn,i,{action,card,color:0})
    assert.equal(res.status,200,res.error)
  }
  assert.fail('UNO quá dài')
})
