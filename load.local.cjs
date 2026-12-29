// Chỉ tạo máy chủ thử nghiệm trên loopback. Không đọc URL hay dữ liệu triển khai.
const http=require('node:http')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const disk=process.argv.includes('--disk')
let db,server,temp
const fs=require('node:fs')
async function run(){
  if(disk){
    const path=require('node:path')
    temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'disk-load-'))
    delete process.env.TURSO_DATABASE_URL
    delete process.env.VERCEL
    delete process.env.ALERT_WEBHOOK
    process.env.DB_PATH=path.join(temp,'test.sqlite')
    server=(await import('./serve.mjs')).server
    db=require('./backend/server').db
  }else{
    db=new DatabaseSync(':memory:')
    server=http.createServer(require('./backend/request')(db))
  }
  await new Promise(done=>server.listen(0,'127.0.0.1',done))
  const base='http://127.0.0.1:'+server.address().port+(disk?'/api':'')
  const clients=await Promise.all(Array.from({length:40},async(_,i)=>{
    const res=await fetch(base+'/me')
    await res.json()
    const cookie=res.headers.get('set-cookie').split(';')[0]
    return async (path,body={})=>{
      const response=await fetch(base+'/'+path,{method:'POST',headers:{cookie,'Content-Type':'application/json'},
        body:JSON.stringify({type:'guest',name:'Player '+i,...body}),signal:AbortSignal.timeout(8000)})
      const data=await response.json()
      assert.equal(response.status,200,path+' '+JSON.stringify(data))
      return data
    }
  }))
  const times=[]
  const seats=await Promise.all(clients.map(call=>call('caro/quick')))
  assert.equal(new Set(seats.map(r=>r.code)).size,20)
  for(let round=0;round<3;round++){
    await Promise.all(clients.map(async(call,i)=>{
      const {code,token}=seats[i]
      const room=await call('caro/state',{code,token})
      assert.equal(room.names.length,2)
      assert.ok(room.names.includes('Player '+i))
    }))
  }
  console.log('40 players paired into 20 rooms, 120 state checks passed')
  for(let j=0;j<5;j++)await Promise.all(clients.map((call,i)=>call('results/finish',{src:'stars',game:'local-run-'+i+'-'+j,res:1})))
  const paths=['hub/home','hub/pulse','lounge/rooms','hub/events','profile/view','arena/guild']
  const start=performance.now()
  await Promise.all(clients.map(async(call,i)=>{
    for(let j=0;j<(disk?36:12);j++){
      const t=performance.now()
      if(disk&&j%8===0)await call('results/finish',{src:'stars',game:'disk-'+i+'-'+j,res:1})
      else await call(paths[(i+j)%paths.length])
      times.push(performance.now()-t)
    }
  }))
  const ms=performance.now()-start
  times.sort((a,b)=>a-b)
  assert.equal(db.prepare('SELECT count(*) n FROM game_results').get().n,disk?400:200)
  console.log({disk,clients:clients.length,requests:times.length,seconds:+(ms/1000).toFixed(2),rps:Math.round(times.length*1000/ms),
    p50ms:Math.round(times[times.length/2]),p95ms:Math.round(times[Math.floor(times.length*.95)]),maxMs:Math.round(times.at(-1))})
}
run().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>{server?.close();server?.closeAllConnections();db?.close();if(temp)fs.rmSync(temp,{recursive:true,force:true})})
