const assert=require('node:assert/strict')
const pick=require('./pick.cjs')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/rut-go'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:360,height:740},hasTouch:!i})
  p.setDefaultTimeout(15000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).first().click()
 const start=p=>click(p,/Bắt đầu chơi/)
 async function pull(p,id){
  await pick(p,'.tbPanel .gs-btn','#'+(id+1)+' ')
  await click(p,/Thử độ lỏng/)
  await click(p,/Rút nhẹ/)
 }
 await start(a)
 await a.waitForTimeout(1000)
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'timber-check.png')})
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 const rect=await a.locator('.tbScene canvas').boundingBox()
 const x=rect.x+rect.width*.44,y=rect.y+rect.height*.52
 await a.mouse.move(x,y)
 await a.mouse.down()
 await a.mouse.move(x+160,y+35,{steps:12})
 await a.mouse.up()
 await click(a,/Giữa/)
 await a.reload()
 await start(a)
 await pull(a,0)
 await click(a,/Giữa/)
 await pull(a,1)
 await a.getByText(/Tháp đổ/).first().waitFor()
 await a.waitForTimeout(1800)
 await click(a,/Chơi lại/)
 await a.reload()
 await click(a,/Online/)
 await start(a)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.timber h2').filter({hasText:'Phòng '}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(a,/Bắt đầu trận/)
 await pull(a,0)
 await click(a,/Giữa/)
 await pull(b,1)
 await a.getByText(/Tháp đổ/).first().waitFor()
 await click(a,/Chơi lại/)
 await b.locator('.tbScene').waitFor()
 assert.deepEqual(errors,[])
 console.log('Timber OK')
 }catch(e){console.error(errors);console.error(await Promise.all((await Promise.all(browser.contexts().flatMap(c=>c.pages()))).map(p=>p.locator('body').innerText().then(t=>t.slice(0,450)))));throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
