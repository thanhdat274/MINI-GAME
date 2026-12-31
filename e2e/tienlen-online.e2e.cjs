// Phòng Tiến lên: một máy tính, một điện thoại và một máy lấp chỗ. Chạy sau khi build: node e2e/tienlen-online.e2e.cjs
const assert=require('node:assert/strict')
const {join}=require('node:path')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const shots=process.env.SHOTS||require('node:os').tmpdir()
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/tien-len',errors=[]
 const browser=await chromium.launch({channel:'chrome'})
 const open=async view=>{
  const p=await(await browser.newContext(view)).newPage()
  p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message))
  return p
 }
 const shot=(p,what)=>p.screenshot({path:join(shots,'tienlen-phong-'+what+'.png')})
 const button=(p,name)=>p.getByRole('button',{name})
 const fits=async(p,what,tall=true)=>assert.deepEqual(await p.evaluate(tall=>{
  const out=[],d=document.documentElement
  if(d.scrollWidth>innerWidth)out.push('cuộn ngang')
  if(tall&&d.scrollHeight>innerHeight+1)out.push('cuộn dọc '+d.scrollHeight+'/'+innerHeight)
  for(const el of document.querySelectorAll('.tl-pick,.tl-actions button,.tl-seat')){const r=el.getBoundingClientRect();if(r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)out.push('tràn '+el.className)}
  return out
 },tall),[],what)
 try{
  const host=await open({viewport:{width:1280,height:800},colorScheme:'light'})
  const guest=await open({viewport:{width:375,height:667},hasTouch:true,isMobile:true,colorScheme:'dark'})
  await host.goto(root)
  await button(host,/Online/).first().click()
  assert.equal(await button(host,/^Khó/).count(),0,'Online vẫn hiện độ khó')
  await button(host,/Bắt đầu chơi/).click()
  await button(host,'Tạo phòng riêng').click()
  const code=(await host.locator('.tl-lobby h2').innerText()).match(/\d{6}/)[0]
  assert.ok(await button(host,'Chờ thêm một người').isDisabled())
  await host.getByRole('switch',{name:'Tới trắng'}).waitFor()
  // Đổi kiểu bài thì luật phòng đổi theo.
  await host.getByLabel('Kiểu bài').click();await host.getByRole('option',{name:'Miền Bắc'}).click()
  await host.getByRole('switch',{name:'Tới trắng'}).waitFor({state:'detached'})
  await host.getByLabel('Kiểu bài').click();await host.getByRole('option',{name:'Miền Nam'}).click()
  await host.getByRole('switch',{name:'Tới trắng'}).click()
  await guest.goto(root+'?phong='+code)
  await guest.locator('.tl-lobby').waitFor()
  await button(host,'Chia bài').waitFor()
  assert.equal(await button(guest,'Chia bài').count(),0,'Khách chia được bài')
  await fits(host,'phòng chờ máy tính');await fits(guest,'phòng chờ điện thoại')
  await Promise.all([shot(host,'cho'),shot(guest,'cho-dt')])
  await button(host,'Chia bài').click()
  await Promise.all([host,guest].map(p=>p.locator('.tl-pick').first().waitFor()))
  const hands=await Promise.all([host,guest].map(p=>p.locator('.tl-pick').allInnerTexts()))
  assert.deepEqual(hands.map(h=>h.length),[13,13])
  assert.ok(!hands[0].some(c=>hands[1].includes(c)),'Hai người trùng bài')
  assert.equal(await host.locator('.tl-seat').count(),3)
  await fits(host,'bàn máy tính');await fits(guest,'bàn điện thoại')
  // Tải lại trang thì về thẳng bàn với đúng bài cũ.
  await guest.reload();await guest.locator('.tl-pick').first().waitFor()
  await guest.setViewportSize({width:740,height:360});await guest.waitForTimeout(400)
  await fits(guest,'bàn điện thoại ngang');await shot(guest,'ngang')
  await guest.setViewportSize({width:375,height:667})
  // Mỗi người tự đánh theo gợi ý tới hết ván.
  const over=p=>p.locator('.tl-over')
  const drive=async(p,name)=>{
   let shown=false
   for(let n=0;n<70;n++){
    await over(p).or(p.locator('.tl-mine[data-turn]')).first().waitFor({timeout:60000})
    if(await over(p).count())return n
    const before=await p.locator('.tl-pick').count(),hint=button(p,/Gợi ý/)
    try{
     if(await hint.isDisabled())await button(p,'Bỏ lượt').click({timeout:3000})
     else{await hint.click({timeout:3000});if(!shown){shown=true;await shot(p,name)}await button(p,/^Đánh/).click({timeout:3000})}
    }catch(e){if(!await over(p).count()&&await p.locator('.tl-mine[data-turn]').count())throw e}
    await p.waitForFunction(b=>document.querySelector('.tl-over')||!document.querySelector('.tl-mine[data-turn]')||document.querySelectorAll('.tl-pick').length!==b,before)
   }
   throw new Error('Ván không dừng')
  }
  const turns=await Promise.all([drive(host,'choi'),drive(guest,'choi-dt')])
  await Promise.all([host,guest].map(p=>p.waitForTimeout(400)))
  await fits(host,'kết quả máy tính');await fits(guest,'kết quả điện thoại')
  await Promise.all([shot(host,'ket'),shot(guest,'ket-dt')])
  assert.equal(await over(guest).locator('li').count(),4)
  assert.equal(await button(guest,'Ván tiếp').count(),0)
  await button(host,'Ván tiếp').click()
  await guest.getByText('Ván 2',{exact:true}).waitFor()
  // Rời giữa ván: máy đánh thay, chủ phòng vẫn chơi tiếp được.
  await button(guest,'Rời phòng').first().click()
  await guest.locator('.cv-ask .primary').click()
  await button(guest,/Bắt đầu chơi/).waitFor()
  assert.ok(!guest.url().includes('phong='))
  await host.waitForFunction(()=>document.querySelectorAll('.tl-seat .tl-face>i').length===0)
  assert.deepEqual(errors,[])
  console.log('Đạt',turns.join(' / '),'lượt')
 }finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
