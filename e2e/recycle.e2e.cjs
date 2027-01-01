const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const out=process.env.SHOT
// Đồng hồ máy chủ tua nhanh được để khỏi chờ máy tái chế.
const real=Date.now
let skip=0
Date.now=()=>real()+skip
async function run(){
 const {load,answer,bins,trash}=await import('../frontend/src/games/recycle/rules.mjs')
 const {server}=await import('../serve.mjs')
 const {db}=require('../backend/server')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 const p=await browser.newPage({viewport:{width:375,height:790},hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
 p.setDefaultTimeout(6000)
 const btn=name=>p.getByRole('button',{name}).first(),tab=name=>p.getByRole('radio',{name,exact:true}).click()
 const shot=async name=>{
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Cuộn ngang: '+name)
  if(out){await p.waitForTimeout(600);await p.screenshot({path:out+'/'+name+'.png'})}
 }
 const api=(path,body={})=>p.evaluate(([path,body])=>fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()),[path,body])
 const sync=()=>api('recycle/sync'),enter=()=>btn(/Bắt đầu chơi/).click()
 const edit=(table,change)=>{const row=db.prepare('SELECT owner,data FROM '+table).get(),g=JSON.parse(row.data);change(table==='markets'?g.g:g);db.prepare('UPDATE '+table+' SET data=?,version=version+1 WHERE owner=?').run(JSON.stringify(g),row.owner)}
 const bin=k=>btn('Thùng '+bins[k][1].toLowerCase())
 const size=b=>b.evaluate(e=>e.getBoundingClientRect().height)
 // Làm đúng từng món theo luật, `from` là số món đã làm, `to` là nơi dừng.
 async function sort(from=0,to=99){
  const list=load((await sync()).g.job)
  for(const v of list.slice(from,to)){
   const a=answer(v)
   if(a.includes('w'))await btn('🚿 Rửa').click()
   if(a.includes('s'))await btn('✂️ Tháo rời').click()
   for(const k of a.replace(/\D/g,''))await bin(Number(k)).click()
  }
 }
 await p.goto(root+'/nha-may-tai-che');await shot('m-start');await enter()
 await btn(/Khu phố/).waitFor();await shot('m-home')
 await btn(/Khu phố/).click();await p.locator('.rc-bins').waitFor();await shot('m-sort')
 assert.ok(await size(bin(0))>=44)
 // Món đầu: gợi ý, rồi kéo thả vào thùng. Kéo ra ngoài thì không mất món.
 const list=load((await sync()).g.job),first=answer(list[0])
 await btn(/Gợi ý 1/).click();await p.locator('.rc-hint').waitFor();await shot('m-hint')
 if(first.includes('w'))await btn('🚿 Rửa').click()
 const drop=async to=>{
  const a=await p.locator('.rc-item').boundingBox()
  await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down()
  await p.mouse.move((a.x+to.x)/2,(a.y+to.y)/2);await p.mouse.move(to.x,to.y)
  if(to.name)await shot(to.name)
  await p.mouse.up()
 }
 await p.waitForTimeout(400);await drop({x:180,y:20});await p.getByText('Món 1/').waitFor()
 const box=await bin(Number(first.at(-1))).boundingBox()
 await drop({x:box.x+box.width/2,y:box.y+box.height/2,name:'m-drag'})
 await p.getByText('Món 2/').waitFor();await p.getByText(/đúng 1/).waitFor()
 // Món thứ hai cố ý bỏ sai, rồi tải lại trang vẫn giữ đúng chỗ.
 await bin(answer(list[1]).includes('0')?6:0).click();await p.locator('.rc-bad').waitFor();await shot('m-wrong')
 await p.reload();await enter();await p.getByText('Món 3/').waitFor()
 await sort(2);await p.getByText('Đúng '+(list.length-1)+'/'+list.length+' món').waitFor();await shot('m-result')
 await btn(/^Nhận .* xu và nguyên liệu/).click();await btn(/Khu phố/).waitFor()
 const one=await sync();assert.ok(one.g.coins>0);assert.equal(one.g.loads,1)
 // Kho đủ nguyên liệu, mở các trò khác để có rác và chỗ nhận quà.
 for(const k of ['farm','factory','freight','bistro','market','port','tailor','town'])await api(k+'/sync')
 edit('recycles',g=>{g.raw=[40,40,40,40,40,9];g.xp=200;g.coins+=900;g.leaf=120;g.garden=[0,2,3];g.up.press=1})
 edit('farms',g=>{g.xp=90});edit('markets',g=>{g.customers=12});edit('ports',g=>{g.sent=2})
 await p.setViewportSize({width:1250,height:820});await p.reload();await enter()
 await btn(/Siêu thị 2 chuyến/).waitFor()
 await tab('Tái chế');await shot('d-works')
 for(const name of ['Phân hữu cơ','Phụ tùng']){await p.locator('.rc-line',{hasText:name}).getByRole('button',{name:'Chạy máy'}).click();await p.getByText('Máy đã chạy.').waitFor()}
 await tab('Gom rác');await shot('d-home')
 await btn(/Siêu thị 2 chuyến/).click();await p.locator('.rc-bins').waitFor()
 // Món hai chất liệu ở cấp cao có tháo rời.
 const two=load((await sync()).g.job),n=two.findIndex(v=>trash[v.i][1].length>1)
 await sort(0,Math.max(n,0))
 if(n>=0){await btn('✂️ Tháo rời').click();await p.getByText('Phần 1/2').waitFor();await shot('d-split');for(const k of trash[two[n].i][1])await bin(k).click();await sort(n+1)}
 await shot('d-result');await btn(/^Nhận .* xu và nguyên liệu/).click();await btn(/Siêu thị 1 chuyến/).waitFor()
 skip=600000;await p.reload();await enter()
 await btn('Lấy 3 phân hữu cơ').click();await p.getByText(/Đã cất 3 phân hữu cơ/).waitFor()
 await btn('Lấy 3 phụ tùng').click();await p.getByText(/Đã cất 3 phụ tùng/).waitFor()
 await tab('Đơn hàng');await shot('d-orders');await btn(/^Bán · /).click();await p.getByText(/Đã bán 1 /).waitFor()
 await tab('Chuỗi')
 await p.locator('.rc-line',{hasText:'Nông trại'}).getByRole('button').click();await p.getByText(/Nông trại nhận 2 phân hữu cơ/).waitFor()
 assert.equal((await api('farm/sync')).farm.green,8)
 await btn(/Gửi miễn phí tới siêu thị/).click();await p.getByText(/Đã gửi 1 .* tới siêu thị/).waitFor()
 await btn(/vải vụn · được/).click();await p.getByText(/Xưởng may nhận/).waitFor();await shot('d-chain')
 await tab('Vườn');await shot('d-garden');await p.locator('.rc-line',{hasText:'Ghế gỗ pallet'}).getByRole('button').click();await p.getByText('Đã đặt ghế gỗ pallet vào vườn.').waitFor()
 await tab('Nâng cấp');await p.locator('.rc-line',{hasText:'Cân điện tử'}).getByRole('button').click();await p.getByText('Đã nâng cấp cân điện tử.').waitFor();await shot('d-up')
 // Đổi sang Nhanh tay, có đồng hồ.
 await btn(/Đổi chế độ/).click();await p.locator('dialog[open] .primary').click()
 await btn('⚡ Nhanh tay').click();await enter();await tab('Gom rác');await btn(/Khu phố/).click()
 await p.locator('.rc-time').waitFor();await shot('d-fast')
 await p.evaluate(()=>document.documentElement.dataset.theme='dark');await shot('d-fast-dark')
 await p.setViewportSize({width:375,height:667});await shot('m-fast-dark')
 const inside=await p.locator('.rc-bins').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1)
 assert.ok(inside,'Thùng phải nằm trọn trong màn hình')
 await btn('Trả chuyến').click();await p.locator('dialog[open] .primary').click();await btn(/Khu phố/).waitFor()
 for(const [name,file] of [['Gom rác','m-home-dark'],['Tái chế','m-works-dark'],['Đơn hàng','m-orders'],['Chuỗi','m-chain'],['Vườn','m-garden'],['Nâng cấp','m-up']]){await tab(name);await shot(file)}
 await p.evaluate(()=>document.documentElement.dataset.theme='light')
 await btn('Cách chơi').click();await p.getByText(/Pin, bóng đèn, bình xịt/).waitFor({state:'attached'});await shot('m-guide')
 for(const [path,name] of [['van-chuyen-hang-hoa?don=recycle','x-freight'],['quan-ly-cang-bien?tab=kho','x-port'],['nong-trai-vui-ve','x-farm'],['thi-tran-hanh-phuc','x-town'],['quan-ly-sieu-thi','x-market']]){
  await p.goto(root+'/'+path);const go=btn(/Bắt đầu chơi/);if(await go.isVisible().catch(()=>false)||await go.waitFor({timeout:1500}).then(()=>1,()=>0))await go.click();await p.waitForTimeout(700);await shot(name)
 }
 assert.deepEqual(errors,[])
 console.log('Recycle OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
