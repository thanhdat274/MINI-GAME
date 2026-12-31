const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/may-ban-da'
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
  await click(a,/Bắt đầu chơi/)
  await click(a,/Tách ba/)
  await click(a,/^Bắn$/)
  await a.getByText(/2\/32 phát/).waitFor()
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await a.goto(root)
  await click(a,/Cùng máy/)
  await click(a,/Bắt đầu chơi/)
  await click(a,/^Bắn$/)
  await a.getByText('Lượt đội Đỏ').waitFor()
  await a.goto(root)
  await click(a,/Online/)
  await click(a,/Bắt đầu chơi/)
  await click(a,/Tạo phòng riêng/)
  await a.waitForURL(/phong=/)
  const b=await open(1200,a.url())
  await click(a,/Bắt đầu trận/)
  await b.locator('.sg-field').waitFor()
  await b.reload()
  await b.locator('.sg-field').waitFor()
  await click(a,/^Bắn$/)
  await b.getByText('Đến lượt bạn').waitFor()
  await click(b,/^Bắn$/)
  await a.getByText('Đến lượt bạn').waitFor()
  for(const p of [a,b])await p.getByText('2/32 phát').waitFor()
  assert.deepEqual(errors,[])
  console.log('Siege solo, shared and online OK')
 }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
