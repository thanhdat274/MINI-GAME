const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const pick=require('./pick.cjs')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/chim-canh-cut-day-nhau'
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:360,height:740},hasTouch:!i})
  p.setDefaultTimeout(7000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).first().click()
 await click(a,/Bắt đầu chơi/)
 const el=a.locator('.pengIce')
 await el.waitFor()
 const rect=await el.boundingBox()
 assert.ok(rect.width>250)
 await a.touchscreen.tap(rect.x+rect.width*.6,rect.y+rect.height*.65)
 assert.notEqual(await a.getByLabel('Lực',{exact:true}).inputValue(),'65')
 await click(a,/Chốt hướng/)
 await a.getByText(/Vòng 2|Kết thúc/).first().waitFor()
 console.log('Touch + solo OK')
 await a.reload()
 await click(a,/Online/)
 await click(a,/Bắt đầu chơi/)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.pengRow b').first().innerText()).slice(-6)
 await b.goto(root+'?phong='+code)
 await pick(a,'.room-rules button','Băng nứt')
 await b.getByText('Ô băng nứt sẽ vỡ thành hố cuối vòng').first().waitFor({state:'attached'})
 await click(a,/Bắt đầu trận/)
 await b.locator('.pengIce').waitFor()
 assert.ok((await b.locator('.pengIce').boundingBox()).width>400,'Sân băng bị co ở màn rộng')
 await click(a,/Chốt hướng/)
 await click(b,/Chốt hướng/)
 await Promise.all(pages.map(p=>p.getByText(/Vòng 2|Kết thúc/).first().waitFor()))
 assert.deepEqual(errors,[])
 console.log('Online OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
