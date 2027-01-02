const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/sinh-ton-dao-hoang'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:360,height:740},hasTouch:!i})
  p.setDefaultTimeout(15000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root)
  await p.getByRole('button',{name:/Bắt đầu chơi/}).click()
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('radio',{name}).or(p.getByRole('button',{name})).first().click()
 const map=a.locator('.isMap')
 await map.waitFor()
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'island-check.png')})
 const rect=await map.boundingBox()
 await a.touchscreen.tap(rect.x+rect.width*(.5-2/11),rect.y+rect.height*.5)
 await a.locator('.isGoal').filter({hasText:'2/18'}).waitFor()
 await click(a,/Bạn bè/)
 const url=await a.getByLabel('Liên kết đảo').inputValue()
 await b.goto(url)
 await b.locator('.isGame header').filter({hasText:'2/10'}).waitFor()
 await b.keyboard.press('ArrowRight')
 await click(b,/Đập đá/)
 await b.locator('.isGoal').filter({hasText:'2\/16'}).waitFor()
 assert.ok((await b.locator('.isGame').boundingBox()).width>600)
 await a.reload()
 await click(a,/Bắt đầu chơi/)
 await a.locator('.isGoal').filter({hasText:'2/18'}).waitFor()
 await click(a,/Toàn đảo/)
 await click(a,/Xem gần/)
 await click(b,/Bạn bè/)
 await click(b,/Về đảo của tôi/)
 await b.locator('.isGame header').filter({hasText:'1/10'}).waitFor()
 assert.deepEqual(errors,[])
 console.log('Touch, controls, invite, shared island, own island and reload OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
