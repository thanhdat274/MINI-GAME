// Kiểm thử Lô tô trên Chrome. Chạy sau khi build frontend. SHOTS=<thư mục> để lưu ảnh màn hình.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
// Tua giờ máy chủ để không phải đợi gọi hết số.
let skew=0
const real=Date.now
Date.now=()=>real()+skew
const {finish,start}=require('../frontend/src/games/loto/rules.mjs')
assert.ok(finish&&start)
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/lo-to'
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 const open=async(size,dark,url=root)=>{
  const context=await browser.newContext({viewport:size,hasTouch:size.width<500,colorScheme:dark?'dark':'light'})
  const p=await context.newPage()
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'&&!/40[0-9]/.test(m.text()))errors.push(m.text())})
  await p.addInitScript(()=>{const old=Date.now;window.skew=0;Date.now=()=>old()+window.skew})
  await p.goto(url)
  return p
 }
 const click=(p,name)=>p.getByRole('button',{name}).first().click()
 const shot=(p,name)=>process.env.SHOTS&&p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
 const fits=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'cuộn ngang')
 // Đánh dấu mọi số đã gọi có trên vé.
 const markAll=p=>p.evaluate(()=>{
  const called=new Set([...document.querySelectorAll('.loto-board .on')].map(x=>x.textContent))
  document.querySelectorAll('.loto-tickets button[aria-pressed=false]').forEach(b=>{if(called.has(b.textContent.trim()))b.click()})
 })
 const phone={width:375,height:812},desk={width:1200,height:820}
 const solo=async()=>{
  const p=await open(phone,false)
  await p.locator('.entry-choices').first().waitFor()
  await shot(p,'1-bat-dau')
  await click(p,/Tự chơi/);await click(p,/3 vé/);await click(p,/^Nhanh/)
  await click(p,/Bắt đầu chơi/)
  const first=await p.locator('.loto-tickets').innerText()
  await click(p,/Đổi vé/)
  assert.notEqual(await p.locator('.loto-tickets').innerText(),first)
  assert.equal(await p.locator('.loto-grid button').count(),0)
  await click(p,/Gọi số luôn/)
  await p.locator('.loto-kinh').waitFor()
  await p.locator('.loto-count').getByText('1',{exact:true}).waitFor()
  await fits(p)
  // Hô khi chưa kín thì bị khóa.
  await p.locator('.loto-grid button').first().click()
  await p.locator('.loto-kinh').click()
  await p.getByText('Chưa kín hàng').waitFor()
  assert.ok(await p.locator('.loto-kinh').isDisabled())
  for(let i=0;i<90&&!await p.locator('.loto-kinh.go').count();i++){
   await p.evaluate(()=>{window.skew+=3000})
   await p.waitForTimeout(190)
   await markAll(p)
   if(i===12)await shot(p,'2-dang-choi')
  }
  await click(p,'Tạm dừng')
  await p.locator('.loto-pause button').click()
  await shot(p,'3-cho-kinh')
  await p.locator('.loto-kinh.go').click()
  await p.getByText('Đang dò vé').waitFor()
  await p.getByText('Bạn Kinh rồi').waitFor()
  await fits(p)
  await shot(p,'4-thang')
  await click(p,/Chơi lại/)
  await p.getByRole('button',{name:/Đổi vé/}).waitFor()
  await click(p,/Đổi chế độ/)
  await p.locator('dialog[open]').waitFor()
  await shot(p,'5-hoi-lai')
  await p.locator('dialog[open] .primary').click()
  await p.getByText('Kỷ lục của bạn').waitFor()
 }
 const bots=async()=>{
  const p=await open(desk,true)
  await click(p,/Đấu máy/);await click(p,/^30/);await click(p,/Tự động/)
  await click(p,/Bắt đầu chơi/)
  // Con trỏ nằm ngay mép nút thì nút nhấp nhô vì hiệu ứng rê chuột.
  await p.mouse.move(700,60)
  await click(p,/Gọi số luôn/)
  await p.locator('.loto-kinh').waitFor()
  await p.evaluate(()=>{window.skew+=5000*17})
  await p.waitForTimeout(400)
  await shot(p,'6-dau-may-toi')
  await p.evaluate(()=>{window.skew+=5000*80})
  await p.locator('.loto-play.over h2').waitFor()
  await p.getByText('30 người chơi').click()
  await shot(p,'7-may-thang-toi')
  await fits(p)
 }
 const caller=async()=>{
  const p=await open(phone,true)
  await click(p,/Người hô/);await click(p,/Bắt đầu chơi/)
  for(let i=0;i<6;i++)await click(p,/Số tiếp theo/)
  await click(p,/Tạm dừng/)
  const got=await p.locator('.loto-board .on').allInnerTexts()
  assert.equal(got.length,6)
  const input=p.getByLabel('Các số trên hàng vừa Kinh')
  await input.fill(got.slice(0,5).join(' '))
  await p.getByText('Đúng rồi, các số này').waitFor()
  await fits(p)
  await shot(p,'8-nguoi-ho')
  const no=await p.locator('.loto-board span:not(.on)').first().innerText()
  await input.fill(no)
  await p.getByText('Chưa gọi: '+no).waitFor()
  await p.reload()
  await click(p,/Người hô/)
  await p.getByText('Ván đang gọi dở').waitFor()
  await click(p,/Bắt đầu chơi/)
  assert.ok(await p.locator('.loto-board .on').count()>=6)
 }
 const online=async()=>{
  const a=await open(phone,false)
  await click(a,/Online/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
  const code=(await a.locator('.loto-lobby h2').first().innerText()).match(/\d{6}/)[0]
  const b=await open(desk,false,root+'?phong='+code)
  await b.locator('.loto-lobby').waitFor()
  await a.getByText('2/30').waitFor()
  await fits(a)
  await shot(a,'9-phong-cho')
  await a.getByRole('switch',{name:/Tự đánh dấu/}).click()
  await a.getByRole('switch',{name:/Tự đánh dấu/,checked:true}).waitFor()
  await b.locator('.room-rules > div').filter({hasText:'Tự đánh dấu'}).getByText('Có').waitFor()
  await click(a,/Phát vé/)
  await click(b,/Gọi số luôn/);await click(a,/Gọi số luôn/)
  await b.locator('.loto-kinh').waitFor()
  await b.reload()
  await b.locator('.loto-kinh').waitFor()
  assert.equal(await b.locator('.loto-tickets .loto-ticket').count(),2)
  let winner
  for(let i=0;i<90&&!winner;i++){
   skew+=5000
   await a.waitForTimeout(150)
   for(const p of [a,b])if(await p.locator('.loto-kinh.go').count()){winner=p;break}
   // Máy khách biết giờ mới sau lần hỏi kế tiếp.
   if(!winner)await a.waitForTimeout(i%4?0:900)
  }
  assert.ok(winner)
  await winner.locator('.loto-kinh.go').click()
  const other=winner===a?b:a
  await other.getByText(/hô KINH!/).waitFor()
  await shot(other,'10-do-ve')
  await Promise.all([a,b].map(p=>p.locator('.loto-play.over').waitFor()))
  await winner.getByText('Bạn Kinh rồi').waitFor()
  await click(a,/Về phòng chờ/)
  await b.locator('.loto-lobby').waitFor()
  await b.getByText('🏆 1').waitFor()
  await click(b,/Rời phòng/)
  await a.getByText('1/30').waitFor()
 }
 try{
  const only=process.env.ONLY?.split(','),list=Object.fromEntries(Object.entries({solo,bots,caller,online}).filter(([k])=>!only||only.includes(k)))
  const all=await Promise.allSettled(Object.entries(list).map(([name,f])=>f().then(()=>console.log(name+' OK'),e=>{e.message=name+': '+e.message;throw e})))
  const bad=all.filter(r=>r.status==='rejected')
  if(bad.length)throw new AggregateError(bad.map(r=>r.reason),bad.map(r=>r.reason.message).join('\n'))
  assert.deepEqual(errors,[])
  console.log('Lô tô Chrome OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
