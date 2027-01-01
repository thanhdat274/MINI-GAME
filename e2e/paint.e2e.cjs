const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const click=(p,name)=>p.locator('main button, #mode-slot>:last-child').filter({hasText:name}).first().click()
async function stroke(p){
 await p.getByRole('button',{name:'Đỏ',exact:true}).click()
 const svg=p.locator('.gs-sketch')
 await svg.scrollIntoViewIfNeeded()
 const {x,y}=await svg.boundingBox()
 await p.mouse.move(x+35,y+30)
 await p.mouse.down()
 await p.mouse.move(x+150,y+150,{steps:15})
 await p.mouse.up()
 await svg.locator('path[stroke="#e5355a"]').waitFor()
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
}
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port+'/ve-hinh-doan-chu'
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const [a,b]=await Promise.all([1,2].map(async()=>{
   const p=await browser.newPage({viewport:{width:360,height:760}})
   p.setDefaultTimeout(6000)
   p.on('pageerror',e=>console.error(e.message))
   await p.goto(url)
   return p
 }))
 await click(a,'Chơi chung')
 await click(a,'Bắt đầu chơi')
 for(let i=0;i<5;i++){
  await click(a,'Xem từ')
  const word=(await a.locator('.paintGame h2').innerText()).split('“')[1].split('”')[0]
  await stroke(a)
  await click(a,'Che từ')
  assert(!await a.locator('.paintGame h2').innerText().then(t=>t.includes('“')))
  await a.getByLabel('Đáp án',{exact:true}).fill(word)
  await click(a,'Đoán')
  if(i<4)await click(a,'Đổi người')
 }
 await a.getByText(/đúng 5\/5/).waitFor()
 await click(a,'Về menu')
 console.log('local OK')
 await click(a,'Phòng online')
 await click(a,'Bắt đầu chơi')
 await click(a,'Tạo phòng')
 await clickWait(a,'Chép link')
 await b.goto(a.url())
 await click(a,'Bắt đầu')
 for(const [artist,guesser] of [[a,b],[b,a]]){
   const word=await artist.locator('.paintGame p').filter({hasText:'Từ của bạn'}).locator('b').innerText()
   await stroke(artist)
   const red=guesser.locator('.gs-sketch path[stroke="#e5355a"]')
   await red.waitFor()
   await click(artist,'Hoàn tác')
   await red.waitFor({state:'detached'})
   await stroke(artist)
   await red.waitFor()
   await guesser.getByLabel('Câu trả lời').fill(word)
   await click(guesser,'Gửi')
 }
 await clickWait(a,'Phục thù')
 console.log('online OK')
 }finally{await browser.close();server.close()}
}
const clickWait=(p,name)=>p.locator('.paintGame button').filter({hasText:name}).first().waitFor()
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
