const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/dau-gia-kho-hang-bi-an'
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
 const photo=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'auction-'+n+'.png'),fullPage:true})
 const start=p=>click(p,/Bắt đầu chơi/)
 await start(a)
 await click(a,/Soi ·/)
 await a.reload()
 await click(a,/Tiếp tục/)
 assert.equal(await a.locator('.aucCrates .aucItem').count(),4)
 await photo(a,'mobile')
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await click(a,/Lưu và thoát/)
 await click(a,/Chung thiết bị/)
 await start(a)
 await click(a,/Nhận lượt/)
 await click(a,/Trả /)
 await a.getByText(/Chuyển máy cho Người 2/).waitFor()
 await a.reload()
 await click(a,/^Online$/)
 await start(a)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.auctionGame h2').filter({hasText:'Phòng '}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(a,/Mở phiên đấu giá/)
 await click(a,/Soi ·/)
 await a.locator('.aucCrates .aucItem').nth(3).waitFor()
 await b.locator('.aucCrates').waitFor()
 assert.equal(await b.locator('.aucCrates .aucItem').count(),3)
 await click(a,/Trả /)
 await click(b,/Bỏ lượt/)
 for(let i=1;i<=6;i++)await click(a,new RegExp('Mở thùng '+i+'$'))
 await a.getByText(/Đã mở 6/).waitFor()
 const fix=a.getByRole('button',{name:/Sửa ·/})
 if(await fix.count())await fix.first().click()
 await click(a,/Bán tất cả/)
 await click(a,/Qua ngày/)
 await b.getByText(/Online · 2\/5/).waitFor()
 await photo(b,'pc')
 assert.ok(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 console.log('Auction Chrome OK')
 }catch(e){console.error(errors);console.error(await Promise.all(browser.contexts().flatMap(c=>c.pages()).map(p=>p.locator('body').innerText().then(t=>t.slice(-500)))));throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
