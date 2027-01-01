const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
for(const mode of [0,2,3,4])test('Phòng, đồng bộ, máy thay thế và tái đấu '+mode,t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let now=10000000,code
 t.mock.method(Date,'now',()=>now)
 const api=require('./ink')(db)
 function call(i,op,status=200){
  let reply
  api(op,{code,mode,map:2,match:1,name:'P'+i,x:0,z:0,a:0,fire:true,weapon:0},'user'+i,(r,s=200)=>{
   assert.equal(s,status)
   reply=r
  })
  return reply
 }
 code=call(0,'create').code
 const count=mode?3:12
 for(let i=1;i<count;i++)call(i,'join')
 if(!mode)call(12,'join',409)
 call(1,'start',409)
 const g=call(0,'start')
 assert.equal(g.map,2)
 assert.equal(g.players.length,mode*2||12)
 call(0,'sync')
 now+=200
 assert.ok(call(1,'sync').players[0].painted>0)
 call(2,'leave')
 now+=200
 assert.ok(call(0,'sync').players[2].painted>0)
 for(let j=0;j<6;j++){
  now+=30000
  call(1,'sync')
  call(0,'sync')
 }
 assert.equal(call(0,'sync').phase,'end')
 assert.equal(call(0,'start').match,2)
})
