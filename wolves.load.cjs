const assert=require('node:assert/strict')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function test(){
 const {server}=await import('./serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port+'/api/wolves/'
 const cookies=[],ids=Array.from({length:50},(_,i)=>i)
 let code,step=0
 async function call(i,op,value,status=200){
  const res=await fetch(url+op,{method:'POST',headers:{'content-type':'application/json',cookie:cookies[i]||''},body:JSON.stringify({name:'Test '+i,code,step,value,o:{mode:'extended'}})})
  if(res.headers.has('set-cookie'))cookies[i]=res.headers.get('set-cookie').split(';')[0]
  const s=await res.json()
  assert.equal(res.status,status,op+' '+i+' '+JSON.stringify(s.error))
  return s
 }
 try{
  code=(await call(0,'create')).code
  await Promise.all(ids.slice(1).map(i=>call(i,'join')))
  await call(50,'join',null,400)
  let state=await call(0,'start')
  const views=await Promise.all(ids.map(i=>call(i,'sync')))
  const fool=views.find(s=>s.card==='fool').me
  assert.equal(new Set(views.map(s=>s.me)).size,50)
  assert.ok(views.every(s=>!s.cards))
  for(const p of ['deal','elect','night','potion','talk','vote','defend','jury']){
   assert.equal(state.phase,p)
   step=state.step
   if(['talk','defend'].includes(p))await call(0,'next')
   else await Promise.all(views.map((s,i)=>{
    if(p==='potion'&&s.card!=='witch'||p==='jury'&&s.me===fool)return
    return call(i, 'sync').then(r=>call(i,'pick',['vote','jury'].includes(p)&&r.me!==fool?fool:-1))
   }))
   state=await call(0,'sync')
  }
  assert.equal(state.win,'Kẻ chán đời')
  console.log('50 HTTP sessions, full extended game OK')
 }finally{server.close()}
}
test().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})

