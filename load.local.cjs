// Chỉ tạo máy chủ thử nghiệm trên loopback. Không đọc URL hay dữ liệu triển khai.
const http=require('node:http')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const db=new DatabaseSync(':memory:')
const server=http.createServer(require('./backend/request')(db))
async function run(){
  await new Promise(done=>server.listen(0,'127.0.0.1',done))
  const base='http://127.0.0.1:'+server.address().port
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
  for(let j=0;j<5;j++)await Promise.all(clients.map((call,i)=>call('results/finish',{src:'stars',game:'local-run-'+i+'-'+j,res:1})))
  const paths=['hub/home','hub/pulse','lounge/rooms','hub/events','profile/view','arena/guild']
  const start=performance.now()
  await Promise.all(clients.map(async(call,i)=>{
    for(let j=0;j<12;j++){
      const t=performance.now()
      await call(paths[(i+j)%paths.length])
      times.push(performance.now()-t)
    }
  }))
  const ms=performance.now()-start
  times.sort((a,b)=>a-b)
  assert.equal(db.prepare('SELECT count(*) n FROM game_results').get().n,200)
  console.log({clients:clients.length,requests:times.length,seconds:+(ms/1000).toFixed(2),rps:Math.round(times.length*1000/ms),
    p50ms:Math.round(times[240]),p95ms:Math.round(times[456]),maxMs:Math.round(times.at(-1))})
}
run().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>{server.close();server.closeAllConnections();db.close()})
