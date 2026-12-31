// Đánh Tiến lên với máy tới hết trận. Chạy sau khi build: node e2e/tienlen.e2e.cjs
const assert=require('node:assert/strict')
const {join}=require('node:path')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const shots=process.env.SHOTS||require('node:os').tmpdir()
async function play(root,{name,people,mode,law,...view},errors){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage(view)
 p.setDefaultTimeout(40000)
 p.on('pageerror',e=>errors.push(name+': '+e.message))
 const shot=what=>p.screenshot({path:join(shots,`tienlen-${name}-${what}.png`)})
 const pick=async re=>{
  const b=p.getByRole('button',{name:re}).first(),next=p.getByRole('button',{name:'Lựa chọn tiếp'})
  await b.evaluate(el=>el.click())
  if(await next.isVisible())await p.waitForTimeout(50)
 }
 const fits=async what=>{
  const bad=await p.evaluate(()=>{
   const out=[],d=document.documentElement
   if(d.scrollWidth>innerWidth)out.push('cuộn ngang')
   if(d.scrollHeight>innerHeight+1)out.push('cuộn dọc '+d.scrollHeight+'/'+innerHeight)
   for(const el of document.querySelectorAll('.tl-pick,.tl-actions button,.tl-seat')){const r=el.getBoundingClientRect();if(r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)out.push('tràn '+el.className)}
   return out
  })
  assert.deepEqual(bad,[],name+' '+what)
 }
 await p.goto(root)
 await p.getByRole('button',{name:/Bắt đầu chơi/}).waitFor()
 await shot('dau')
 await pick(new RegExp('^'+people+' người'));await pick(/^1 ván/);if(law)await pick(law==='sam'?/^Sâm lốc/:/^Tiến lên miền Bắc/)
 else await pick(mode==='count'?/^Đếm lá/:/^Nhất nhì/)
 if(law!=='bac')await pick(/Luôn đánh hết/)
 const size=law==='sam'?10:13
 await p.getByRole('button',{name:/Bắt đầu chơi/}).click()
 await p.locator('.tl-pick').first().waitFor()
 assert.equal(await p.locator('.tl-pick').count(),size)
 assert.equal(await p.locator('.tl-seat').count(),people-1)
 await p.waitForTimeout(400);await fits('mới chia');await shot('chia')
 let turns=0,reloaded=false
 const over=p.locator('.tl-over'),mine=p.locator('.tl-mine[data-turn]')
 for(let i=0;i<120;i++){
  await over.or(mine).first().waitFor({timeout:60000})
  if(await over.count())break
  if(turns===2&&!reloaded){
   // Tải lại giữa ván: chơi tiếp đúng bài cũ.
   reloaded=true
   const before=await p.locator('.tl-pick').count()
   await p.reload();await p.getByRole('button',{name:/^▶ Chơi tiếp/}).click()
   await p.locator('.tl-pick').first().waitFor()
   assert.equal(await p.locator('.tl-pick').count(),before)
   continue
  }
  const quiet=p.getByRole('button',{name:'Không báo'})
  if(await quiet.count()){await fits('hỏi báo sâm');await shot('sam');await quiet.click();await quiet.waitFor({state:'detached'});continue}
  const hint=p.getByRole('button',{name:/Gợi ý/}),pass=p.getByRole('button',{name:'Bỏ lượt'})
  if(await hint.isDisabled())await pass.click()
  else{
   await hint.click()
   assert.ok(await p.locator('.tl-pick[aria-pressed=true]').count()>0)
   if(turns===3){await p.waitForTimeout(300);await fits('đang chọn');await shot('chon')}
   if(turns%2)await p.keyboard.press('Enter');else await p.getByRole('button',{name:/^Đánh/}).click()
  }
  turns++
  await p.waitForTimeout(120)
 }
 assert.ok(turns>1)
 await p.waitForTimeout(400);await fits('kết quả');await shot('ket')
 assert.equal(await p.locator('.tl-over li').count(),people)
 await p.getByRole('button',{name:'Chơi lại'}).click()
 assert.equal(await p.locator('.tl-pick').count(),size)
 await p.getByRole('button',{name:/Đổi chế độ/}).click()
 await p.locator('.cv-ask .primary').click()
 await p.getByRole('button',{name:/^▶ Chơi tiếp/}).waitFor()
 console.log(name,turns,'lượt')
 }finally{await browser.close()}
}
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/tien-len'
 const errors=[]
 try{
  const jobs=[
   {name:'may-tinh',people:4,viewport:{width:1280,height:800},colorScheme:'light'},
   {name:'may-tinh-toi',people:3,mode:'count',viewport:{width:1366,height:680},colorScheme:'dark'},
   {name:'dien-thoai',people:4,viewport:{width:375,height:667},hasTouch:true,isMobile:true,colorScheme:'light'},
   {name:'dien-thoai-toi',people:2,viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme:'dark'},
   {name:'bac',people:4,law:'bac',viewport:{width:375,height:667},hasTouch:true,isMobile:true,colorScheme:'dark'},
   {name:'bac-pc',people:2,law:'bac',viewport:{width:1280,height:800},colorScheme:'light'},
   {name:'sam',people:4,law:'sam',viewport:{width:360,height:640},hasTouch:true,isMobile:true,colorScheme:'light'},
   {name:'sam-pc',people:3,law:'sam',viewport:{width:1280,height:720},colorScheme:'light'},
   {name:'ngang',people:4,mode:'count',viewport:{width:740,height:360},hasTouch:true,isMobile:true,colorScheme:'light'}
  ]
  // Hai trang một lúc để máy yếu không nghẽn.
  const work=async()=>{for(let job;job=jobs.shift();)await play(root,job,errors)}
  await Promise.all([work(),work()])
  assert.deepEqual(errors,[])
  console.log('Đạt')
 }finally{server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
