const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const farm=require('./farm')
test('Chợ, chống mua trùng, hội và quyền khách',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let now=1000000
 const api=farm(db,()=>now),players={}
 function call(id,op,i,seed,status=200,visit){
  let reply
  api(op,{name:id,rev:players[id]?.farm.rev,code:visit,i,seed,social:true},id,(r,s=200)=>{
   assert.equal(s,status,r.error)
   if(s===200)players[id]=r
   reply=r
  })
  return reply
 }
 for(const id of ['A','B','C']){
  const {farm:f,code}=call(id,'sync')
  f.bag[0]=8
  db.prepare('UPDATE farms SET data=? WHERE code=?').run(JSON.stringify(f),code)
 }
 const a=players.A.code
 call('A','offer',0,8)
 const listing=call('B','sync').market[0]
 assert.equal(listing.code,a)
 call('B','trade',a,listing.offer.token)
 call('C','trade',a,listing.offer.token,400)
 assert.equal(call('A','sync').farm.coins,128)
 assert.equal(players.B.farm.coins,112)
 assert.equal(players.B.farm.bag[0],9)
 assert.equal(call('C','sync').farm.coins,120)
 players.C.farm.rev=players.A.farm.rev
 call('C','offer',0,8,400,a)
 call('A','club',a)
 call('B','club',a)
 for(const id of ['A','B'])for(let k=0;k<5;k++)call(id,'donate',0)
 assert.equal(call('A','claim',0).farm.coins,248)
 call('A','claim',0,null,400)
 assert.equal(call('B','claim',0).farm.coins,232)
 call('B','club','',null,400)
 now+=86400000
 assert.equal(call('B','club','').farm.club,'')
})
