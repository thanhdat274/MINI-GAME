const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
// SHOTS=<thư mục>: lưu thêm ảnh chụp để xem giao diện.
const shots=process.env.SHOTS
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port,url=root+'/quan-ly-khach-san'
 const browser=await chromium.launch({channel:'chrome'}),errors=[]
 async function open(options){
  const context=await browser.newContext(options),p=await context.newPage()
  p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>m.type()==='error'&&!/Failed to load resource/.test(m.text())&&errors.push(m.text()))
  return p
 }
 const phone={viewport:{width:375,height:740},hasTouch:true},desk={viewport:{width:1220,height:860},colorScheme:'dark'}
 const button=(p,s)=>p.locator('main button, #mode-slot>:last-child').filter({hasText:s}).first()
 const click=(p,s)=>button(p,s).click()
 const go=p=>click(p,'Bắt đầu chơi')
 const fits=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'cuộn ngang')
 const shot=async(p,name)=>{await fits(p);if(shots)await p.screenshot({path:shots+'/'+name+'.png',fullPage:true})}
 const yes=p=>p.locator('.cv-ask .primary').click()
 // Người chơi thật: chạm vào phòng cần việc, phòng trống sáng viền, ô xây.
 async function work(p,done,ms){
  const end=Date.now()+ms
  while(Date.now()<end&&!await done()){
   await p.evaluate(()=>{const f=s=>document.querySelector(s);(f('.hotel-room.is-pay')||f('.hotel-room.can')||[...document.querySelectorAll('.hotel-room.calls')].at(0)||[...document.querySelectorAll('.hotel-room.is-dirty')].find(x=>!x.querySelector('.work'))||f('.hotel-build:not(:disabled)'))?.click()})
   await p.waitForTimeout(250)
  }
 }
 async function solo(){
  const p=await open(phone)
  await p.goto(root+'/the-loai/mo-phong');await p.locator('a[href="/quan-ly-khach-san"]').first().click()
  await button(p,'Bắt đầu chơi').waitFor();assert.equal(await p.locator('.hotel-house').count(),0)
  await shot(p,'start-375');await go(p);await p.locator('.hotel-count').waitFor()
  const ended=()=>p.locator('.hotel-end').isVisible()
  await p.locator('.hotel-lobby button').first().waitFor();await p.locator('.hotel-lobby button').first().click()
  await p.locator('.hotel-room.can').first().click();await p.locator('.hotel-room.is-stay').waitFor()
  await work(p,ended,25000);await click(p,'Mở rộng');await shot(p,'play-375')
  await work(p,ended,75000);assert(await ended());await shot(p,'end-375')
  await p.getByText('Hoàn thành màn 1').waitFor();await click(p,'Màn tiếp theo');await p.locator('.hotel-goal').filter({hasText:'Màn 2'}).waitFor()
  await click(p,'Đổi chế độ');await yes(p);await button(p,'Bắt đầu chơi').waitFor()
  assert.equal(await p.locator('.entry-choices').filter({hasText:/^Màn ·/}).locator('button').count(),2)
  console.log('khởi nghiệp trên điện thoại OK')
 }
 async function every(){
  const p=await open(desk);await p.goto(url)
  for(const [name,hotels] of [['Đấu máy',2],['Sinh tồn',0],['Đấu đội',2],['Săn khách VIP',4],['Đoàn khách lớn',0],['Tự do',0]]){
   await click(p,name);if(name==='Săn khách VIP')await shot(p,'start-desktop-dark')
   await go(p);await p.locator('.hotel-lobby button').first().waitFor()
   assert.equal(await p.locator('.hotel-race span').count(),hotels)
   if(name==='Săn khách VIP'){await work(p,()=>false,14000);await shot(p,'vip-desktop-dark')}
   if(name==='Tự do'){
    await click(p,'Xây');await click(p,'Lưu và thoát');await p.reload();await click(p,'Tự do')
    await p.getByText('Đã lưu · 5 phòng').waitFor();await go(p);await p.locator('.hotel-room').nth(4).waitFor();await click(p,'Lưu và thoát')
    await click(p,'Ván mới');await go(p);await yes(p);await p.locator('.hotel-room').nth(3).waitFor();assert.equal(await p.locator('.hotel-room').count(),4)
   }else{await click(p,'Đổi chế độ');await yes(p)}
  }
  await click(p,'Cách chơi').catch(()=>p.getByRole('button',{name:/Cách chơi/}).first().click())
  await p.getByText('Chạm một vị khách ở sảnh').first().waitFor()
  console.log('6 chế độ còn lại, lưu ván, Cách chơi OK')
 }
 async function rooms(){
  const [a,b,c]=await Promise.all([open(phone),open({...phone,colorScheme:'dark'}),open(desk)])
  await a.goto(url);await click(a,'Đấu đội');await click(a,'Online ·');await go(a);await click(a,'Tạo phòng')
  await a.locator('h2').filter({hasText:'Phòng'}).waitFor();await a.waitForURL(/phong=/)
  await b.goto(a.url());await b.locator('.room-seats li:not(.room-free)').nth(1).waitFor();await a.locator('.room-seats li:not(.room-free)').nth(1).waitFor()
  await shot(a,'room-375');await click(a,'Bắt đầu')
  await Promise.all([a,b].map(p=>p.locator('.hotel-lobby button').first().waitFor()))
  await click(b,'Xây');await b.locator('.hotel-room').nth(4).waitFor()
  await b.waitForTimeout(1600);assert.equal(await b.locator('.hotel-room').count(),5)
  await work(b,()=>false,9000);await shot(b,'team-375-dark')
  await b.reload();await b.locator('.hotel-race').waitFor();assert(await b.locator('.hotel-room').count()>=5)
  await click(b,'Rời phòng');await yes(b);await button(b,'Bắt đầu chơi').waitFor()
  // Tìm trận: hai người chọn cùng chế độ thì vào chung phòng.
  await click(a,'Rời phòng');await yes(a);await button(a,'Bắt đầu chơi').waitFor();await c.goto(url)
  for(const p of [a,c]){await click(p,'Đoàn khách lớn');await click(p,'Online ·');await go(p);await click(p,'Tìm trận');await p.locator('.room-seats').waitFor()}
  await c.locator('.room-seats li:not(.room-free)').nth(1).waitFor()
  await a.locator('.room-seats li:not(.room-free)').nth(1).waitFor();await click(a,'Bắt đầu')
  await Promise.all([a,c].map(p=>p.locator('.hotel-lobby button').first().waitFor()))
  await click(c,'Xây');await a.locator('.hotel-room').nth(5).waitFor()
  console.log('phòng online, tải lại, tìm trận OK')
 }
 try{await Promise.all([solo(),every(),rooms()]);assert.deepEqual(errors,[])}
 catch(e){console.error(errors);throw e}
 finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
