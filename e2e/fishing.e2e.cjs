const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 const [a,b]=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1220,height:820}:{width:360,height:740},hasTouch:!i})
  p.setDefaultTimeout(8000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root+'/cau-ca-thu-gian')
  return p
 }))
 const click=(p,s)=>p.locator('main button, #mode-slot>:last-child').filter({hasText:s}).first().click()
 const ok=p=>p.locator('.cv-ask .primary').click()
 const go=p=>click(p,'Bắt đầu chơi')
 await click(a,'Đảo bí ẩn')
 await a.getByText(/Sưu tầm 14 loài để mở/).waitFor()
 await go(a)
 const reel=a.getByRole('button',{name:'Giữ để thu dây'})
 const caught=a.locator('.fishCatch')
 // Cá có thể sổng khi giật chậm hoặc đứt dây, lúc đó thả câu lại.
 for(let n=0;n<6&&!await caught.count();n++){
 await a.getByRole('button',{name:'Thả câu'}).tap()
 await a.locator('.fishNow').tap({timeout:12000})
 await reel.or(caught).or(a.getByRole('button',{name:'Thả câu'})).first().waitFor()
 // Cá hiếm phải kéo dây: thu khi dây chùng, thả khi dây căng.
 for(let i=0;i<300&&await reel.count();i++){
  const box=await reel.boundingBox()
  if(!box)break
  await a.mouse.move(box.x+20,box.y+20)
  const tension=await a.locator('.fishStatus,.fishGame').first().evaluate(()=>[...document.querySelectorAll('.fishGame label progress')].at(-1)?.value??0)
  if(tension>65)await a.mouse.up()
  else if(tension<40)await a.mouse.down()
  await a.waitForTimeout(60)
 }
 await a.mouse.up()
 await caught.or(a.getByRole('button',{name:'Thả câu'})).first().waitFor()
 }
 await caught.waitFor()
 // Nhả tay khi cá vừa lên bờ không được tự thả câu lần nữa.
 await a.waitForTimeout(500)
 assert.equal(await caught.count(),1)
 assert(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await a.reload()
 await click(a,'Bể cá')
 const tank=a.getByText(/Bể cá \d\/8/)
 const n=+(await tank.innerText()).match(/Bể cá (\d)/)[1]
 assert.ok(n>=1)
 await a.locator('.fishAlbum button:enabled').first().tap()
 await a.getByText('Bể cá '+(n-1)+'/8').waitFor()
 await a.locator('.fishAlbum button:enabled').first().tap()
 await a.getByText('Bể cá '+n+'/8').waitFor()
 await click(a,'Quay lại')
 console.log('touch, catch and aquarium OK')
 await click(a,'Thi câu online');await go(a);await click(a,'Tạo phòng')
 await a.locator('.fishGame h2').filter({hasText:'Phòng chờ'}).waitFor()
 await b.goto(a.url());await b.locator('.fishGame h2').filter({hasText:'Phòng chờ'}).waitFor()
 await click(a,'Bắt đầu thi')
 await b.locator('.fishWater').waitFor()
 await b.keyboard.press('Space')
 await b.locator('.fishNow').waitFor()
 await b.keyboard.press('Space')
 await a.locator('.fishRanks').filter({hasText:'1 cá'}).waitFor()
 await click(b,'Rời phòng');await ok(b)
 await a.getByText(/Kết quả cuộc thi/).waitFor()
 await click(a,'Thi lại cùng phòng');await a.locator('.fishGame h2').filter({hasText:'Phòng chờ'}).waitFor()
 assert.deepEqual(errors,[])
 console.log('online + keyboard OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
