const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 const [a,b]=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1220,height:820}:{width:360,height:740},hasTouch:!i})
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root+'/thu-thanh')
  return p
 }))
 const click=(p,s)=>p.locator('main button, #mode-slot>:last-child').filter({hasText:s}).first().click()
 const ok=p=>p.locator('.cv-ask .primary').click()
 const go=p=>click(p,'Bắt đầu chơi')
 const pad=(p,i)=>p.getByRole('button',{name:'Ô xây '+i,exact:true})
 await go(a)
 await pad(a,3).tap()
 await click(a,'Xây tháp Cung')
 await click(a,'Nâng 75')
 await click(a,'Bán +94')
 await a.locator('.tdBar strong').filter({hasText:'199'}).waitFor()
 await click(a,'Xây tháp Cung')
 await click(a,'Đợt 1')
 await click(a,'❄️ Băng')
 await click(a,'☄️ Lửa')
 assert(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await a.getByLabel('Tạm dừng',{exact:true}).click()
 await click(a,'Đổi chế độ')
 await a.reload();await a.getByText(/Đợt 1/).waitFor();await go(a)
 await pad(a,3).tap()
 await a.getByText(/Cung · Cấp 1/).waitFor()
 await a.getByLabel('Tạm dừng',{exact:true}).click()
 await click(a,'Đổi chế độ')
 console.log('touch, spells, upgrades, sell and resume OK')
 await click(a,'Online');await go(a);await click(a,'Tạo phòng')
 await a.locator('.tdGame h2').filter({hasText:'Phòng chờ'}).waitFor()
 await b.goto(a.url())
 await pad(a,6).tap();await pad(b,6).click()
 await click(a,'Xây tháp Cung')
 await click(b,'Nâng 75')
 for(const p of [a,b])await p.locator('.tdBar strong').filter({hasText:'105'}).waitFor()
 await click(b,'Đợt 1')
 await a.locator('.tdBar span').filter({hasText:'1/12'}).waitFor()
 await click(b,'Rời phòng');await ok(b)
 await a.getByText('Đồng đội đã rời trận').waitFor()
 assert.deepEqual(errors,[])
 console.log('two-player sync OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
