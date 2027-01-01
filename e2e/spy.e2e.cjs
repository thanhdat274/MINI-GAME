const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const click=(p,name)=>p.locator('main button, #mode-slot>:last-child').filter({hasText:name}).first().click({timeout:6000})
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port+'/ai-la-gian-diep'
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const pages=await Promise.all([1,2,3].map(async()=>{
  const p=await browser.newPage({viewport:{width:360,height:740}})
  p.on('pageerror',e=>console.error(e.message))
  await p.goto(url)
  return p
 }))
 const [a,b,c]=pages
 await click(a,'Chuyền điện thoại')
 await click(a,'Bắt đầu chơi')
 await click(a,'Chia bài')
 for(let i=0;i<5;i++){
   await click(a,'Xem từ')
   await click(a,'Đã nhớ')
 }
 for(let i=0;i<5;i++)await click(a,'Đã mô tả')
 await click(a,'Bỏ phiếu ngay')
 for(let i=0;i<5;i++){
   await click(a,'Mở phiếu')
   await a.locator('.spyGame .spyGrid button').first().click()
 }
 assert.match(await a.locator('.spyGame').innerText(),/bị loại/)
 assert(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log('local OK')
 for(const mode of ['Chat online','Chơi trực tiếp']){
  await a.goto(url)
  await click(a,mode)
  await click(a,'Bắt đầu chơi')
  await click(a,'Tạo phòng')
  await a.locator('.secret h2').waitFor({timeout:5000})
  for(const p of [b,c]){
   await p.goto(a.url())
   await click(p,'Vào phòng')
   await p.locator('.secret h2').waitFor({timeout:5000})
  }
  await click(a,'Bắt đầu chơi')
  for(const p of pages)await click(p,'Đã ghi nhớ')
  for(const p of pages){
    if(mode==='Chat online'){
      await p.getByPlaceholder('Mô tả từ của bạn').fill('gợi ý vui',{timeout:5000})
      await click(p,'Gửi')
    }else await click(p,'Đã mô tả')
  }
  if(mode==='Chat online'){
    await a.getByPlaceholder('Nhập tin nhắn').fill('nghi quá',{timeout:5000})
    await click(a,'Gửi')
    await b.getByText(/nghi quá/).waitFor({timeout:5000})
  }
  await click(a,'Bỏ phiếu ngay')
  for(const p of pages)await p.locator('.spyGame .spyGrid button').first().click({timeout:5000})
  await click(a,'Chơi lại')
  await click(b,'Đã ghi nhớ')
  console.log(mode,'OK')
 }
 await a.goto(url)
 await click(a,'Chat online')
 await click(a,'Bắt đầu chơi')
 await click(a,'Tạo phòng')
 await a.locator('.secret h2').waitFor({timeout:5000})
 await b.goto(a.url())
 await click(b,'Vào phòng')
 await b.locator('.secret h2').waitFor({timeout:5000})
 await click(a,'Đổi chế độ')
 await b.getByText('Bắt đầu chơi',{exact:true}).waitFor({timeout:5000})
 console.log('host transfer OK')
 }finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})

