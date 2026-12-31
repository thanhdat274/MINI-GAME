const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/dieu-phoi-duong-sat'
 let browser
 try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const errors=[]
  async function open(width,url=root){
   const p=await browser.newPage({viewport:{width,height:812},hasTouch:width===375,colorScheme:width===375?'dark':'light'})
   p.setDefaultTimeout(20000)
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
   await p.goto(url)
   return p
  }
  const click=(p,name)=>p.getByRole('button',{name}).first().click()
  const a=await open(375)
  await click(a,/Cách chơi/)
  await a.getByText(/Đưa tàu về đúng ga ghi/).first().waitFor()
  await a.goto(root)
  await click(a,/Bắt đầu chơi/)
  await a.locator('.rr-controls button').first().tap()
  await a.locator('.rr-controls').getByText('Dừng',{exact:true}).waitFor()
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(process.env.RAIL_SHOTS)await a.screenshot({path:'rail-mobile.png'})
  await click(a,/Tạm dừng/)
  await a.locator('.rr-end').waitFor()
  console.log('Solo OK')
  await a.goto(root)
  await click(a,/Online/)
  await click(a,/Bắt đầu chơi/)
  await click(a,/Tạo phòng riêng/)
  await a.waitForURL(/phong=/)
  const b=await open(1200,a.url())
  await click(a,/Bắt đầu trận/)
  await b.locator('.rr-map').waitFor()
  await b.reload()
  await b.locator('.rr-map').waitFor()
  await b.locator('.rr-controls button').nth(2).click()
  await a.locator('.rr-controls').getByText('CD',{exact:true}).waitFor()
  assert.ok((await b.locator('.rr-map').boundingBox()).width>700)
  if(process.env.RAIL_SHOTS)await b.screenshot({path:'rail-desktop.png'})
  assert.deepEqual(errors,[])
  console.log('Online switching OK')
 }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
