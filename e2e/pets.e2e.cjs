const assert=require('node:assert/strict')
const pick=require('./pick.cjs')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/thu-phuc-thu-cung'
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
 await start(a)
 await click(a,/Cáo Than/)
 for(let i=0;i<3;i++)await click(a,/Huấn luyện/)
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'pets-check.png')})
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await click(a,/Khám phá/)
 await click(a,/Tấn công/)
 await a.reload()
 await start(a)
 await a.getByText(/Lượt 2/).waitFor()
 await click(a,/Thu phục ·/)
 if(await a.getByRole('button',{name:'Rút lui'}).count())await click(a,/Rút lui/)
 await click(a,/Đổi chế độ/)
 await click(a,/Săn thủ lĩnh/)
 await start(a)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.petTop b').innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await pick(b,'.petGame .gs-btn',4)
 await click(a,/Bắt đầu trận/)
 for(let i=0;i<7;i++){
  await Promise.all(pages.map(p=>p.locator('.petMoves, .petGame h2').first().waitFor()))
  if(await a.getByRole('button',{name:'Chơi lại'}).count())break
  for(const p of pages){
   if(await p.locator('.petMoves').count())await click(p,/Tấn công/)
  }
  await a.waitForTimeout(1100)
 }
 await click(a,/Chơi lại/)
 await b.locator('.petMoves').waitFor()
 assert.deepEqual(errors,[])
 console.log('Pets Chrome OK')
 }catch(e){console.error(errors);console.error(await Promise.all(browser.contexts().flatMap(c=>c.pages()).map(p=>p.locator('body').innerText().then(t=>t.slice(-410)))));throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
