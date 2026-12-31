const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
// Hai người chơi một ván. smart: bẻ ghi đúng cho từng tàu, không thì bỏ mặc tới hết ván.
function round(mode,smart,quit=false){
 const db=new DatabaseSync(':memory:')
 let now=100000,code
 const api=require('./rail')(db,()=>now)
 const call=(i,op,data={})=>{let out;api(op,{code,...data},'guest'+i,res=>{out=res});return out}
 code=call(0,'create',{mode}).code
 call(1,'join')
 let g=call(0,'start').game
 const {match}=g
 if(quit)call(1,'leave')
 for(let n=0;n<4000&&g.phase==='play';n++){
  now+=smart?100:2000
  g=call(0,'sync').game
  if(!quit)call(1,'sync')
  if(!smart)continue
  const past=g.trains.filter(t=>t.x>-7).sort((a,b)=>b.x-a.x),want=[...g.bits]
  const first=past.find(t=>t.branch===undefined),busy=past.some(t=>t.x<-1)
  const wait=g.trains.filter(t=>t.x<=-7).sort((a,b)=>a.num-b.num)[0]
  want[0]=want[1]=1
  if(!busy&&wait)want[wait.lane]=0
  if(first)want[2]=first.target>>1
  for(const b of [0,1]){const t=past.find(t=>t.branch===b&&t.dest===undefined);if(t)want[3+b]=t.target&1}
  want.forEach((w,k)=>{if(w!==g.bits[k])call(g.owners[k]===1?1:0,'move',{match,k,was:g.bits[k]})})
 }
 call(0,'sync');call(0,'sync')
 const rows=db.prepare("SELECT player,res FROM game_results WHERE src='rail' ORDER BY player").all().map(r=>({...r}))
 db.close()
 return {g,rows}
}
const both=res=>['guest:guest0','guest:guest1'].map(player=>({player,res}))

test('Ván online ghi kết quả chung cho cả đội, đúng một lần',()=>{
 const won=round(1,true)
 assert.ok(won.g.stars>0)
 assert.deepEqual(won.rows,both(1))
 assert.deepEqual(round(1,false).rows,both(-1))
})
test('Bỏ ván giữa chừng tính thua dù đội thắng, Vô tận không tính',()=>{
 const left=round(1,true,true)
 assert.ok(left.g.stars>0)
 assert.deepEqual(left.rows.map(r=>r.res),[1,-1])
 const endless=round(4,false)
 assert.equal(endless.g.phase,'end')
 assert.deepEqual(endless.rows,[])
})
test('Four dispatchers, spectator, shared switches, host leaves and replay',()=>{
 const db=new DatabaseSync(':memory:')
 let now=100000,code
 const api=require('./rail')(db,()=>now)
 function call(i,op,data={},status=200){
  let out
  api(op,{code,...data},'guest'+i,(res,s=200)=>{assert.equal(s,status,res.error);out=res})
  return out
 }
 code=call(0,'create',{mode:3}).code
 for(let i=1;i<4;i++)assert.equal(call(i,'join').me,i)
 assert.equal(call(4,'join').me,-1)
 call(1,'start',{},409)
 const {match}=call(0,'start').game
 call(4,'move',{match,k:2,was:0},403)
 for(let i=0;i<4;i++)call(i,'move',{k:i+1,was:0,match})
 assert.deepEqual(call(1,'sync').game.bits,[0,1,1,1,1])
 call(0,'leave')
 assert.equal(call(2,'move',{match,k:0,was:0}).game.bits[0],1)
 for(let j=0;j<12;j++){
  now+=10000
  for(let i=1;i<4;i++)call(i,'sync')
 }
 assert.equal(call(1,'sync').game.phase,'end')
 assert.equal(call(1,'start').game.match,match+1)
 db.close()
})
