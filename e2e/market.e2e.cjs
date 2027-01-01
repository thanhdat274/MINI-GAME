const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/quan-ly-sieu-thi'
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
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).or(p.getByRole('radio',{name})).first().click()
 await click(a,/Chơi chung/)
 const url=await a.getByLabel('Liên kết siêu thị').inputValue()
 await b.goto(url)
 await click(b,/Hàng hóa/)
 const apple=b.locator('.mkItems article').first()
 await apple.getByRole('button',{name:/Nhập 5/}).click()
 await apple.getByText(/Kho 7/).waitFor()
 await apple.getByRole('button',{name:/Xếp lên kệ/}).click()
 await apple.getByText(/Kệ 6\/6/).waitFor()
 await a.locator('.mkGame header').filter({hasText:'125 xu'}).waitFor()
 await click(a,/Thu ngân/)
 await a.getByRole('button',{name:/Quét mã/}).tap()
 await a.getByText(/Đã quét 1/).waitFor()
 await a.getByRole('button',{name:/Quét mã/}).tap()
 await a.locator('.mkCoins').waitFor()
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'market-check.png')})
 await click(a,/Xác nhận thanh toán/)
 await a.getByText(/Tiền thừa chưa đúng/).waitFor()
 // Món khách mua tùy theo mùa nên đọc số tiền ngay trên hóa đơn.
 const amount=async label=>parseInt(await a.locator('.mkLine').filter({hasText:label}).locator('b').last().innerText())
 const sum=await amount('Tổng')
 let back=await amount('Khách đưa')-sum
 for(const coin of [10,5,2,1])for(;back>=coin;back-=coin)await click(a,new RegExp('\\+'+coin+' xu'))
 await click(a,/Xác nhận thanh toán/)
 await a.locator('.mkGame header').filter({hasText:125+sum+' xu'}).waitFor()
 await b.locator('.mkGame header').filter({hasText:125+sum+' xu'}).waitFor()
 await click(b,/Nâng cấp/)
 await click(b,/Mở rộng/)
 await b.locator('.mkGame header').filter({hasText:new RegExp('(^|\\D)'+(25+sum)+' xu')}).waitFor()
 assert.ok((await b.locator('.mkGame').boundingBox()).width>600)
 await a.reload()
 await click(a,/Bắt đầu chơi/)
 await a.locator('.mkGame h1').filter({hasText:'Cửa hàng tiện lợi'}).waitFor()
 await click(a,/Hàng hóa/)
 assert.equal(await a.locator('.mkItems article').count(),6)
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 console.log('Shared market, inventory, checkout, expansion and reload OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
