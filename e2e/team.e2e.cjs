// Đấu đội online của Rắn săn mồi và Đặt bom: hai người ở hai trình duyệt, một máy tính và một điện thoại.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
// Máy chủ chạy chung tiến trình, vặn đồng hồ của nó để khỏi chờ hết trận 3 phút. Phải thay trước khi nạp serve.mjs.
const realNow=Date.now
let skip=0
Date.now=()=>realNow()+skip

async function until(what,check,ms=15000){
 const end=realNow()+ms
 for(;;){
  if(await check())return
  if(realNow()>end)throw new Error('Chờ quá lâu: '+what)
  await new Promise(r=>setTimeout(r,60))
 }
}

async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 const errors=[]
 const open=async options=>{
  const p=await(await browser.newContext(options)).newPage()
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>errors.push(e.message))
  return p
 }
 const pair=()=>Promise.all([open({viewport:{width:1366,height:768}}),open({viewport:{width:375,height:667},hasTouch:true,isMobile:true})])
 const close=pages=>Promise.all(pages.map(p=>p.context().close()))
 const button=(p,name)=>p.getByRole('button',{name})
 const fits=async(p,where)=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,where+' bị cuộn ngang')
 // Chủ phòng chọn Online, chọn kiểu đấu đội rồi tạo phòng.
 const create=async(p,path,team)=>{
  await p.goto(root+path)
  await p.locator('.game-entry button',{hasText:/^🌐 Online/}).click()
  await p.locator('.game-entry button',{hasText:team}).last().click()
  await p.locator('.game-entry .primary').click()
  await button(p,/Tạo phòng/).click()
 }

 async function snake(){
  const pages=await pair(),[host,guest]=pages
  const team=(p,name)=>p.locator('.snake-team',{hasText:name})
  const together=async(blue,red)=>{for(const p of pages){
   await team(p,'Đội Xanh · '+blue+'/4').waitFor()
   await team(p,'Đội Đỏ · '+red+'/4').waitFor()
  }}
  await create(host,'/ran-san-moi',/Đấu đội/)
  const code=(await host.locator('.snake-room-code').innerText()).trim()
  assert.match(code,/^\d{6}$/)
  assert.ok(await button(host,/Cần ít nhất 2 người/).isDisabled(),'Một người vẫn bắt đầu được')
  await guest.goto(root+'/ran-san-moi?phong='+code)
  await together(1,1)
  assert.equal(await button(guest,/Bắt đầu trận/).count(),0,'Khách bắt đầu được trận')
  await fits(guest,'Phòng chờ Rắn')
  assert.equal(await guest.evaluate(()=>document.documentElement.scrollHeight-innerHeight),0,'Phòng chờ Rắn phải cuộn trên điện thoại')
  // Khách sang đội của chủ phòng rồi quay lại, cả hai máy cùng thấy.
  await button(guest,/⇄ Sang Đội Xanh/).click()
  await together(2,0)
  await button(guest,/⇄ Sang Đội Đỏ/).click()
  await together(1,1)

  await button(host,/Bắt đầu trận/).click()
  const banner=p=>p.locator('.snake-mode-banner',{hasText:'Xanh'})
  const left=async p=>{const [,m,s]=(await banner(p).innerText()).match(/(\d+):(\d\d)/);return m*60+ +s}
  for(const p of pages){
   await banner(p).waitFor()
   assert.match(await banner(p).innerText(),new RegExp('Xanh \\d+[^]*Đỏ \\d+[^]*Phòng '+code))
   const time=await left(p)
   assert.ok(time>150&&time<=180,'Đồng hồ trận 3 phút hiện '+time+' giây')
  }
  assert.ok(Math.abs(await left(host)-await left(guest))<=2,'Đồng hồ hai máy lệch nhau')
  await fits(guest,'Trận Rắn')
  // Khách tải lại trang giữa trận thì vào thẳng trận cũ.
  await guest.reload()
  await banner(guest).waitFor()
  assert.ok((await banner(guest).innerText()).includes(code))

  // Mỗi lần nhảy ít hơn 12 giây, nếu không máy chủ coi người chơi là mất kết nối.
  const result=p=>p.locator('.snake-result-actions')
  for(let i=0;i<30&&!await result(host).isVisible();i++){skip+=8000;await host.waitForTimeout(500)}
  // Tiêu đề khác nhau ở bên thắng và bên thua, còn tỉ số hai đội phải giống hệt.
  const titles=[],scores=[]
  for(const p of pages){
   await result(p).waitFor()
   titles.push(await p.locator('h2',{hasText:/Chiến thắng|Đội bạn thua|hòa nhau/}).innerText())
   scores.push(await p.locator('.snake-result-cause').innerText())
  }
  assert.match(scores[0],/^Đội Xanh \d+ – \d+ Đội Đỏ$/)
  assert.equal(scores[0],scores[1],'Hai máy báo tỉ số khác nhau')
  const [blue,red]=scores[0].match(/\d+/g).map(Number)
  const expected=blue===red?[/hòa/,/hòa/]:blue>red?[/Chiến thắng/,/thua/]:[/thua/,/Chiến thắng/]
  expected.forEach((want,i)=>assert.match(titles[i],want))
  assert.deepEqual(errors,[])
  await close(pages)
  console.log('OK: Rắn, đổi đội, đồng hồ, tải lại trang, hết giờ:',scores[0])
 }

 async function bomb(){
  const pages=await pair(),[host,guest]=pages
  const seats=(p,name)=>p.locator('.bomb-seats li',{hasText:name})
  // Đếm người thật ở mỗi đội; hai chỗ còn lại phải là máy.
  const together=(blue,red)=>until('hai máy thấy đội '+blue+'-'+red,async()=>{for(const p of pages){
   const list=await p.locator('.bomb-seats li').evaluateAll(all=>all.map(li=>[li.dataset.team,/^Máy /.test(li.querySelector('b').innerText)]))
   const people=t=>list.filter(([team,bot])=>team===t&&!bot).length
   if(list.length!==4||people('0')!==blue||people('1')!==red)return false
  }return true})
  await create(host,'/dat-bom',/Đội 2–2.*thay/)
  const title=host.getByRole('heading',{name:/^Phòng \d{6}$/})
  await title.waitFor()
  const code=(await title.innerText()).match(/\d{6}/)[0]
  assert.equal(await seats(host,'Máy').count(),3)
  await guest.goto(root+'/dat-bom?phong='+code)
  await together(1,1)
  assert.equal(await button(guest,'Bắt đầu').count(),0,'Khách bắt đầu được trận')
  assert.ok(await button(guest,'Ai nấy đánh').isDisabled(),'Khách đổi được cấu hình phòng')
  await fits(guest,'Phòng chờ Đặt bom')
  await button(guest,/⇄ Sang.*Đội xanh/).click()
  await together(2,0)
  await button(guest,/⇄ Sang.*Đội đỏ/).click()
  await together(1,1)
  // Chủ phòng đổi kiểu đấu thì máy khách đổi theo.
  await button(host,'Ai nấy đánh').click()
  await button(guest,/⇄ Sang/).waitFor({state:'detached'})
  await button(host,'Đội 2–2').click()
  await together(1,1)

  for(const p of pages)await button(p,'2D').click()
  await button(host,'Bắt đầu').click()
  for(const p of pages){
   await p.locator('.bomb-hud > div').first().waitFor()
   const names=await p.locator('.bomb-hud b').allInnerTexts()
   assert.deepEqual(names.map(n=>n.trim().slice(0,2)),['🔵','🔵','🔴','🔴'])
   assert.equal(names.filter(n=>n.includes('Máy ')).length,2)
   assert.equal(names.filter(n=>n.includes('(bạn)')).length,1)
  }
  await fits(guest,'Trận Đặt bom')
  // Khách đặt bom thì máy chủ phòng thấy khách hết bom.
  const mine=await guest.locator('.bomb-hud > div').evaluateAll(all=>all.findIndex(d=>d.innerText.includes('(bạn)')))
  assert.ok(mine>=2,'Khách phải ở đội đỏ')
  await guest.locator('.bomb-count').waitFor({state:'detached'})
  const stock=host.locator('.bomb-hud > div').nth(mine).locator('em span')
  assert.match(await stock.innerText(),/1\/1/)
  await until('chủ phòng thấy bom của khách',async()=>{await guest.keyboard.press('Space',{delay:80});return /0\/1/.test(await stock.innerText())},8000)
  // Ván chạy trên máy chủ phòng: chủ phòng tải lại thì cả phòng về sảnh, đội giữ nguyên.
  await host.reload()
  await together(1,1)
  assert.ok(await button(host,'Bắt đầu').isEnabled())
  // Khách rời phòng thì máy vào thế chỗ.
  await button(guest,'Rời phòng').click()
  await until('máy thế chỗ khách',async()=>await seats(host,'Máy').count()===3)
  assert.deepEqual(errors,[])
  await close(pages)
  console.log('OK: Đặt bom, đổi đội, đổi kiểu đấu, bom hiện ở cả hai máy, tải lại trang, rời phòng')
 }

 try{await snake();await bomb()}
 catch(e){console.error(errors);throw e}
 finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
