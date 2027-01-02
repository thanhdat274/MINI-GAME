const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/nong-trai-vui-ve'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(15000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('radio',{name}).or(p.getByRole('button',{name})).first().click()
 for(const [i,p] of pages.entries()){
  await click(p,/Bắt đầu chơi/)
  await p.getByLabel('Gieo ô 1',{exact:true}).waitFor()
  if(process.env.FARM_SHOT)await p.screenshot({path:'farm'+i+'.png'})
  console.log(await p.locator('.farmGame').boundingBox())
  await click(p,/Sân vườn/)
  await p.getByLabel('Sân 2 trống',{exact:true}).click()
  await p.getByLabel('Sân 2 Nhà gỗ',{exact:true}).waitFor()
  await click(p,/Xưởng/)
  await click(p,/Xây · 50 xu/)
  await click(p,/^Hội$/)
 }
 const code=(await a.getByText(/Lập hội/).innerText()).slice(-6)
 await click(a,/Lập hội/)
 await a.getByText(/0\/10 món/).waitFor()
 await b.getByLabel('Mã hội').fill(code)
 await click(b,/Gia nhập/)
 await b.getByText(/0\/10 món/).waitFor()
 await click(b,/^Chợ$/)
 await b.getByText(/Chợ nông dân/).waitFor()
 await click(a,/Ruộng/)
 await click(a,/Lúa mì/)
 await a.getByLabel('Gieo ô 1',{exact:true}).tap()
 await a.locator('.farmLand progress').waitFor()
 assert.deepEqual(errors,[])
 console.log('OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
