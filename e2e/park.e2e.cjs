const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/quan-ly-cong-vien-giai-tri'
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
 const photo=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'park-'+n+'.png'),fullPage:true})
 const start=p=>click(p,/Bắt đầu chơi/)
 await start(a)
 await click(a,/Vòng quay/)
 await click(a,/Ô 2 đất/)
 await click(a,/Đu ngựa/)
 await click(a,/Ô 3 đất/)
 await click(a,/Quầy kem/)
 await click(a,/Mở cửa đón khách/)
 await a.locator('.parkReport').waitFor()
 await a.reload()
 await click(a,/Tiếp tục/)
 await a.locator('.parkReport').waitFor()
 await click(a,/Ô 4 đất/)
 await photo(a,'mobile')
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await click(a,/Lưu và thoát/)
 await click(a,/Hợp tác/)
 await start(a)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.parkGame h2').filter({hasText:'Phòng '}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(a,/Mở công viên/)
 await click(a,/Tàu lượn/)
 await b.getByRole('button',{name:/Ô 1 Tàu lượn/}).waitFor()
 await click(b,/Ô 2 đất/)
 await click(b,/Đu ngựa/)
 await a.getByRole('button',{name:/Ô 2 Đu ngựa/}).waitFor()
 await click(a,/Chốt ngày/)
 await click(b,/Chốt ngày/)
 await Promise.all(pages.map(p=>p.locator('.parkReport').waitFor()))
 assert.equal(await a.locator('.parkReport').innerText(),await b.locator('.parkReport').innerText())
 await click(b,/Ô 3 đất/)
 await photo(b,'pc')
 assert.ok(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 console.log('Park Chrome OK')
 }catch(e){console.error(errors);console.error(await Promise.all(browser.contexts().flatMap(c=>c.pages()).map(p=>p.locator('body').innerText().then(t=>t.slice(-480)))));throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
