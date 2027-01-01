const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']})
 const errors=[]
 try{
 const pages=await Promise.all(Array.from({length:5},async (_,i)=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:360,height:740}})
  p.setDefaultTimeout(8000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root+'/ma-soi')
  return p
 }))
 const a=pages[0],click=(p,name)=>p.locator('main').getByRole('button',{name,exact:true}).click()
 const go=p=>click(p,'▶ Bắt đầu chơi')
 const mode=(p,name)=>p.locator('main button, #mode-slot>:last-child').filter({hasText:name}).first().click()
 const ok=p=>p.locator('.cv-ask .primary').click()
 await go(a)
 for(let i=0;i<10;i++){
  await click(a,'Xem riêng')
  await a.locator('button.moon').click()
 }
 await click(a,'Bỏ phiếu ngay')
 await mode(a,'Đổi chế độ');await ok(a)
 // Chơi với máy: bấm hết lượt của mình tới cuối ván
 await mode(a,'Chơi với máy');await go(a)
 for(let i=0;i<120&&!await a.getByRole('heading',{name:/🏆/}).count();i++){
  const accuse=a.locator('.wolfAccuse .wolfGrid button').first()
  if(process.env.SHOTS&&await accuse.count())await a.screenshot({path:process.env.SHOTS+'/wolf-talk.png'})
  if(i<40&&await accuse.count())await accuse.click()
  const next=a.locator('main button.moon, main button.primary').filter({hasNotText:/Đổi chế độ|Chơi lại/}).first()
  const pick=a.locator('.wolfGame section .wolfGrid button:not([disabled])').first()
  if(await next.count()&&await next.isEnabled())await next.click()
  else if(await pick.count())await pick.click()
  assert(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await a.waitForTimeout(40)
 }
 await a.getByRole('heading',{name:/🏆/}).first().waitFor()
 if(process.env.SHOTS)await a.screenshot({path:process.env.SHOTS+'/wolf-solo.png'})
 console.log('Solo OK')
 await mode(a,'Đổi chế độ');if(await a.locator('.cv-ask .primary').count())await ok(a)
 const all=fn=>Promise.all(pages.map(fn))
 await all(async(p,i)=>{
  await mode(p,'Online');await go(p)
  await p.getByPlaceholder('Tên của bạn').fill('P'+i)
 })
 await click(a,'Tạo phòng riêng')
 const code=await a.locator('.ship-invite strong').innerText()
 await all(async(p,i)=>{
  if(i){await p.getByPlaceholder('Mã phòng').fill(code);await click(p,'Vào phòng')}
 })
 await click(a,'Chia vai')
 const cards=await all(p=>p.locator('.wolfGame details h2').innerText())
 const wolf=cards.findIndex(c=>c.includes('Ma sói'))
 assert.ok(wolf>=0)
 await all(p=>click(p,'Đã nhớ vai'))
 await all(async p=>{
  await p.locator('.wolfGame header h2').filter({hasText:'Đêm'}).waitFor()
  await p.locator('.wolfGame button.moon').click()
 })
 await pages[1].reload()
 await click(pages[1],'Bật nghe')
 await click(a,'Bật mic')
 await pages[1].waitForFunction(()=>document.querySelector('.wolfGame audio')?.currentTime>0,null,{timeout:20000})
 await click(a,'Tắt mic')
 console.log('Voice OK')
 await click(a,'Bỏ phiếu ngay')
 await all(async(p,i)=>{
  await p.locator('.wolfGame header h2').filter({hasText:'Bỏ phiếu kín'}).waitFor()
  await click(p,i===wolf?'Bỏ qua':'P'+wolf)
 })
 await all(p=>p.getByText(/Dân làng thắng/).first().waitFor())
 await click(a,'Chơi lại cùng phòng')
 await all(p=>p.locator('.wolfGame header h2').filter({hasText:'Nhận vai'}).waitFor())
 assert.deepEqual(errors,[])
 console.log('Local and online OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
