const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/gap-thu-bong-3d'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
  const [a,b]=await Promise.all([0,1].map(async i=>{
   const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i,colorScheme:i?'dark':'light'})
   p.setDefaultTimeout(15000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(root)
   return p
  }))
  const click=(p,name)=>p.getByRole('button',{name}).first().click()
  const begin=p=>click(p,/Bắt đầu chơi/)
  const photo=(p,n)=>p.screenshot({path:require('path').join(process.env.SHOTS||require('os').tmpdir(),'claw-'+n+'.png')})
  const fits=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'cuộn ngang')
  const out=async p=>{
   await click(p,/Đổi chế độ|Rời phòng/)
   const ask=p.locator('dialog[open]')
   if(await ask.count())await ask.getByRole('button').last().click()
   await p.getByRole('button',{name:/Bắt đầu chơi/}).waitFor()
  }
  await click(b,/Cách chơi/);await b.getByText('Móc luôn đung đưa').waitFor();await b.reload()
  await photo(a,'menu');await photo(b,'menu-pc');await fits(a)
  // Mọi chế độ trên máy đều vào đúng ván.
  for(const name of ['Tự do','Siêu tốc','Săn thú hiếm','Đấu máy','Chung thiết bị','Cổ điển']){
   await a.getByRole('group',{name:'Chế độ'}).getByRole('button',{name}).click()
   await begin(a)
   await a.locator('.clawStage canvas').waitFor()
   assert.equal(await a.getByRole('group').count(),0,'còn chỗ chọn chế độ trong ván '+name)
   await fits(a)
   if(name==='Đấu máy'){
    await click(a,'Gắp!')
    await a.getByText('Lượt của Máy').waitFor()
    await a.locator('.clawTeams section').nth(1).filter({hasText:'1/3 lượt'}).waitFor()
   }
   if(name!=='Cổ điển')await out(a)
  }
  await photo(a,'mobile')
  await click(a,'Nhìn từ trên');await a.waitForTimeout(300);await photo(a,'top');await click(a,'Nhìn trước')
  const button=a.getByRole('button',{name:'Sang trái'}),box=await button.boundingBox()
  await a.mouse.move(box.x+20,box.y+20);await a.mouse.down();await a.waitForTimeout(600);await a.mouse.up()
  for(let i=5;i>0;i--){
   await a.locator('.clawHud').filter({hasText:'Còn '+i+' lượt'}).waitFor()
   if(i<5)await a.locator('.clawDrop:enabled').waitFor()
   await a.keyboard.press('Space')
   if(i===5){await a.waitForTimeout(1500);await photo(a,'drop')}
  }
  await a.locator('.clawEnd').waitFor();await photo(a,'end')
  await click(a,/Chơi lại/)
  await a.locator('.clawHud').filter({hasText:'Còn 5 lượt'}).waitFor()
  await click(a,/Bộ sưu tập/);await photo(a,'album');await click(a,'Đóng')
  await out(a)
  // Phòng online.
  await a.getByRole('group',{name:'Chế độ'}).getByRole('button',{name:'Online'}).click()
  await begin(a);await click(a,/Tạo phòng riêng/)
  const code=(await a.getByRole('heading',{name:/Phòng [0-9]/}).innerText()).match(/[0-9]{6}/)[0]
  await b.goto(root+'?phong='+code)
  await click(a,/Bắt đầu gắp/)
  await b.locator('.clawStage canvas').waitFor()
  for(let k=0;k<6;k++){
   const p=k%2?b:a
   await p.locator('.clawTurn').filter({hasText:'Lượt của bạn'}).waitFor()
   await p.locator('.clawDrop:enabled').waitFor()
   await p.mouse.move(...await p.locator('.clawStage canvas').boundingBox().then(b=>[b.x+b.width*.6,b.y+b.height*.55]))
   await p.mouse.down();await p.mouse.up()
   if(k===1){await photo(b,'pc');await b.reload();await b.locator('.clawDrop:enabled').waitFor()}
   await p.keyboard.press('Space')
   await p.locator('.clawDrop:disabled').waitFor()
  }
  for(const p of [a,b])await p.locator('.clawEnd').waitFor()
  await photo(b,'online-end')
  await click(a,/Chơi lại/)
  await b.locator('.clawTurn').waitFor()
  await out(b)
  await a.locator('.clawEnd').waitFor()
  assert.deepEqual(errors,[])
  console.log('Claw Chrome OK')
 }catch(e){console.error(errors);for(const p of browser.contexts().flatMap(c=>c.pages()))console.error((await p.locator('body').innerText()).slice(-500));throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
