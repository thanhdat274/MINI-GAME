const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {picture,colorAt}=require('../../../frontend/src/games/color/rules.mjs')
function setup(){
 const db=new DatabaseSync(':memory:'),api=require('./color')(db),saved=Date.now,t={now:saved(),code:''}
 Date.now=()=>t.now
 const call=(i,op,data={},status=200)=>{
  let result
  api(op,{code:t.code,name:'P'+i,...data},'g'+i,(r,s=200)=>{assert.equal(s,status,op+' '+JSON.stringify(r).slice(0,200));result=JSON.parse(JSON.stringify(r))})
  return result
 }
 const results=()=>Object.fromEntries(db.prepare('SELECT player,res FROM game_results').all().map(r=>[r.player.slice(6),r.res]))
 const open=(n,data)=>{t.code='';t.code=call(0,'create',data).code;for(let i=1;i<n;i++)call(i,'join');const s=call(0,'start');t.now+=3000;return s}
 // Một người tô tới hết tranh.
 const solve=i=>{
  let s=call(i,'sync')
  for(let k=0;k<200&&s.phase==='play';k++){
   const pic=picture(s.pic),ops=[]
   for(let c=0;c<s.board.length&&ops.length<60;c++)if(s.board[c]==='.'&&colorAt(pic,c))ops.push([c,colorAt(pic,c)])
   t.now+=1000;s=call(i,'sync',{match:s.match,ops})
  }
  return s
 }
 return {db,t,call,results,open,solve,close(){Date.now=saved;db.close()}}
}
test('Vào phòng, đủ 4 ghế, chỉ chủ phòng được bắt đầu',()=>{
 const x=setup(),{call,t}=x
 try{
  t.code=call(0,'create',{style:'race',pic:'tao',level:'large'}).code
  call(0,'start',{},409)
  for(let i=1;i<4;i++)call(i,'join')
  call(4,'join',{},409);call(4,'sync',{},403);call(1,'start',{},409);call(0,'hack',{},404)
  const s=call(0,'start')
  assert.deepEqual([s.pic,s.level,s.style,s.phase,s.names.length],['tao','small','race','play',4])
  assert.equal(s.ids,undefined)
  call(0,'start',{},409)
 }finally{x.close()}
})
test('Thiết lập lạ được thay bằng mặc định, ván sau đổi tranh ngẫu nhiên',()=>{
 const x=setup()
 try{
  const s=x.open(2,{style:'x',level:'constructor',pic:'__proto__'})
  assert.deepEqual([s.style,s.level],['claim','small'])
  x.solve(1)
  const next=x.call(0,'start')
  assert.equal(next.match,2);assert.notEqual(next.pic,s.pic)
 }finally{x.close()}
})
test('Đua tranh: bàn riêng, xong trước thắng và được ghi một lần',()=>{
 const x=setup()
 try{
  x.open(3,{style:'race',pic:'kem'})
  const s=x.solve(1)
  assert.deepEqual([s.phase,s.winner,s.done],['end',1,true])
  assert.equal(x.call(0,'sync').board.replaceAll('.',''),'')
  x.call(2,'sync')
  assert.deepEqual(x.results(),{g0:-1,g1:1,g2:-1})
 }finally{x.close()}
})
test('Tranh ô: ô đã có chủ không đổi, ván cũ không ăn thao tác',()=>{
 const x=setup()
 try{
  const s=x.open(2,{pic:'tao'}),i=picture('tao').cells.indexOf('1'),ops=[[i,1]]
  x.call(1,'sync',{match:s.match,ops})
  assert.deepEqual(x.call(0,'sync',{match:s.match,ops}).scores,[0,1])
  assert.deepEqual(x.call(0,'sync',{match:9,ops:[[i+1,1]]}).scores,[0,1])
  while(x.t.now<s.until-5000){x.t.now+=5000;x.call(0,'sync');x.call(1,'sync')}
  x.t.now=s.until
  assert.deepEqual([x.call(0,'sync').winner,x.call(1,'sync').done],[1,false])
  assert.deepEqual(x.results(),{g0:-1,g1:1})
 }finally{x.close()}
})
test('Hợp tác: xong cả nhóm, không ghi hạng, một người rời vẫn chơi tiếp',()=>{
 const x=setup()
 try{
  x.open(3,{style:'coop',pic:'hoa'})
  x.call(0,'leave')
  const s=x.solve(1)
  assert.deepEqual([s.done,s.winner,s.gone[0]],[true,-1,true]);assert.notEqual(s.host,0)
  assert.deepEqual(x.results(),{})
 }finally{x.close()}
})
test('Bỏ trận thua, người ở lại thắng, khách mới vào sau ván',()=>{
 const x=setup()
 try{
  x.open(2,{style:'race'});x.call(0,'leave')
  const s=x.call(1,'sync')
  assert.deepEqual([s.phase,s.winner,s.host],['end',1,1]);assert.deepEqual(x.results(),{g0:-1,g1:1})
  assert.deepEqual(x.call(2,'join').names,['P1','P2'])
  x.call(2,'leave');x.call(1,'leave');x.call(1,'sync',{},404)
 }finally{x.close()}
})
test('Mất mạng quá 45 giây thì bị xử thua',()=>{
 const x=setup()
 try{
  x.open(2,{style:'claim',level:'large'})
  let s;for(let k=0;k<11;k++){x.t.now+=5000;s=x.call(1,'sync')}
  assert.deepEqual([s.phase,s.winner],['end',1]);assert.deepEqual(x.results(),{g0:-1,g1:1})
 }finally{x.close()}
})
