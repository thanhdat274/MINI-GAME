const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const games=['race','zombie','ocean','football','orchard','fishing','tower','kitchen','blocks']

function open(game){
  const db=new DatabaseSync(':memory:')
  const api=require(`../games/${game}/${game}`)(db)
  require('./hub')(db)
  const lounge=require('./lounge')(db)
  let code
  function send(op,id,d={},status=200){
    let result
    api(op,{name:'P'+id,code,...d},String(id),(r,s=200)=>{assert.equal(s,status,game+' '+op+' '+JSON.stringify(r));result=r})
    code??=result.code
    return result
  }
  const match=()=>{let r;lounge('match',{name:'Khách',game},undefined,v=>r=v,'khach');return r.code}
  const results=()=>db.prepare('SELECT player,res,online FROM game_results WHERE src=? ORDER BY player').all(game).map(r=>[r.player,r.res,r.online])
  return {db,send,match,results,code:()=>code}
}
for(const game of games)test(game+': tìm trận chỉ thấy phòng công khai, ghi kết quả một lần, chơi lại cùng phòng',()=>{
  const hidden=open(game)
  hidden.send('create',1)
  assert.equal(hidden.match(),undefined)
  hidden.db.close()

  const {db,send,match,results,code}=open(game)
  send('create',1,{public:true})
  assert.equal(match(),code())
  assert.equal(send('join',2).seat,1)
  if(['race','zombie','ocean','fishing','kitchen'].includes(game))send('start',1)
  assert.equal(match(),undefined)
  // Kết thúc ván: người 2 rời, hoặc sửa thẳng trạng thái với trò không kết thúc khi có người rời.
  const table=game==='blocks'?'block_rooms':game+'_rooms'
  if(['zombie','tower','kitchen'].includes(game)){
    const r=JSON.parse(db.prepare(`SELECT data FROM ${table}`).get().data)
    if(game==='kitchen'){r.game.time=90;r.game.served=99}
    else if(game==='zombie')r.game.players.forEach(p=>p.hp=0)
    else Object.assign(r.game,{phase:'fight',hp:1,remaining:0,delay:9,wave:12,mobs:[]})
    r.at=Date.now()-3000
    db.prepare(`UPDATE ${table} SET data=?`).run(JSON.stringify(r))
    send('sync',1)
    const win=game==='zombie'?-1:1
    assert.deepEqual(results(),[['guest:1',win,1],['guest:2',win,1]])
  }else{
    send('leave',2)
    assert.deepEqual(results(),[['guest:1',1,1],['guest:2',-1,1]])
  }
  send('sync',1)
  assert.equal(results().length,2)
  assert.equal(send('again',2).seat,0)
  assert.equal(send('again',1).seat,1)
  send('sync',2)
  assert.equal(results().length,2)
  db.close()
})
test('phòng chờ tự mời ra người đã đóng trang và nhường quyền chủ phòng',t=>{
  t.mock.timers.enable({apis:['Date'],now:1e12})
  const {db,send,match,code}=open('race')
  send('create',1,{public:true});send('join',2);send('sync',2)
  for(let i=0;i<5;i++){t.mock.timers.tick(16000);send('sync',2)}
  assert.equal(send('sync',2).seat,0)
  assert.equal(send('sync',2).users.length,1)
  send('sync',1,{},403)
  assert.equal(match(),code())
  t.mock.timers.tick(40000)
  assert.equal(match(),undefined)
  db.close()
})
