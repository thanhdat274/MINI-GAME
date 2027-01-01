const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const out=process.env.PORT_SHOT
// Đồng hồ máy chủ tua nhanh được để khỏi chờ tàu đi biển.
const real=Date.now
let skip=0
Date.now=()=>real()+skip
async function run(){
 const {deck,cover}=await import('../frontend/src/games/port/rules.mjs')
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 const p=await browser.newPage({viewport:{width:375,height:790},hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
 p.setDefaultTimeout(12000)
 const btn=name=>p.getByRole('button',{name}).first()
 const shot=async name=>{
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Cuộn ngang: '+name)
  if(out){await p.waitForTimeout(600);await p.screenshot({path:out+'/'+name+'.png'})}
 }
 const sync=()=>p.evaluate(()=>fetch('/api/port/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(r=>r.json()))
 await p.goto(root+'/quan-ly-cang-bien')
 await shot('start')
 await btn(/Bắt đầu chơi/).click()
 await btn('Cho cập bến').waitFor()
 await shot('m-home')
 await btn('Cho cập bến').click()
 await btn(/Xếp hàng lên tàu/).click({force:true})
 await p.locator('.pt-deck').waitFor()
 await shot('m-load-empty')
 const ship=(await sync()).g.ships[0],d=deck(ship)
 for(const v of d.solution){
  const piece=btn(new RegExp('^Thùng '+(v.k+1)+','))
  await piece.click()
  for(let n=0;n<v.r;n++)await btn('⟳ Xoay').click()
  // Chạm ô khiến thùng khớp đúng chỗ; kéo thả thùng đầu tiên.
  const cells=cover(d,v),{turn}=await import('../frontend/src/games/port/rules.mjs')
  const first=turn(d.pieces[v.k].cells,v.r)[0],p0=(v.y+first[1])*d.w+v.x+first[0]
  assert.ok(cells.includes(p0))
  const cell=p.locator('[data-p="'+p0+'"]')
  if(v===d.solution[0]){
   const a=await piece.boundingBox(),b=await cell.boundingBox()
   await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down()
   await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:5});await p.mouse.up()
  }else await cell.click({force:true})
  await piece.waitFor({state:'detached'})
  if(v===d.solution[3])await shot('m-load')
 }
 await p.getByText('Kín boong +20%').waitFor()
 await shot('m-load-full')
 await p.setViewportSize({width:1250,height:820})
 await shot('d-load')
 await p.reload()
 await btn(/Bắt đầu chơi/).click()
 await btn(/Xếp hàng lên tàu/).click({force:true})
 await p.getByText('Kín boong +20%').waitFor() // Cách xếp dở còn nguyên sau khi tải lại.
 await btn(/Xuất bến ·/).click()
 await p.getByText(/Tàu xuất bến đi/).waitFor()
 await shot('d-home')
 await p.getByRole('radio',{name:'Kho cảng'}).click();await shot('d-stock')
 await btn('Chuyển hàng').click()
 await p.getByText(/Đã chuyển 1 cà rốt tới siêu thị/).waitFor()
 await p.getByRole('radio',{name:'Nâng cấp'}).click();await btn('80 xu').click()
 await p.getByText('Đã nâng cấp kho bãi.').waitFor();await shot('d-up')
 await p.getByRole('radio',{name:'Nhiệm vụ'}).click();await btn('Nhận nhiệm vụ').click()
 await p.getByText(/Đã nhận nhiệm vụ/).waitFor();await shot('d-quest')
 await p.setViewportSize({width:375,height:667});await shot('m-quest')
 await p.getByRole('radio',{name:'Kho cảng'}).click();await shot('m-stock')
 await p.evaluate(()=>document.documentElement.dataset.theme='dark')
 await p.getByRole('radio',{name:'Nâng cấp'}).click();await shot('m-up-dark')
 await p.getByRole('radio',{name:'Bến cảng'}).click();await shot('m-home-dark')
 await p.setViewportSize({width:1250,height:820});await shot('d-home-dark')
 const coins=(await sync()).g.coins
 skip=600000
 await btn(/^🪙 Nhận/).click()
 await p.getByText(/Tàu từ .* về ·/).waitFor()
 assert.ok((await sync()).g.coins>coins)
 await p.goto(root+'/thi-tran-hanh-phuc');await btn(/Bắt đầu chơi/).click();await p.waitForTimeout(900);await shot('town')
 await p.goto(root+'/van-chuyen-hang-hoa?don=harbor&to=market');await shot('freight-start')
 await btn(/Bắt đầu chơi/).click()
 await p.getByRole('heading',{name:/Kho cảng → Siêu thị/}).waitFor()
 assert.deepEqual(errors,[])
 console.log('Port OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
