const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const out=process.env.SHOT
// Đồng hồ máy chủ tua nhanh được để khỏi chờ trạm phát.
const real=Date.now
let skip=0
Date.now=()=>real()+skip
async function run(){
 const {board,turn,play,flow}=await import('../frontend/src/games/energy/rules.mjs')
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
 const sync=()=>api('energy/sync'),enter=()=>btn(/Bắt đầu chơi/).click()
 const edit=(table,change)=>{const row=db.prepare('SELECT owner,data FROM '+table).get(),g=JSON.parse(row.data);change(table==='markets'?g.g:g);db.prepare('UPDATE '+table+' SET data=?,version=version+1 WHERE owner=?').run(JSON.stringify(g),row.owner)}
 // Xoay từng dây tới đúng hướng mẫu, bỏ qua số lần đã xoay.
 const label=(b,i)=>new RegExp('^Xoay dây hàng '+(Math.floor(i/b.n)+1)+' cột '+(i%b.n+1)+'(,|$)')
 const open=async()=>board((await sync()).g.job)
 async function solve(moves=[]){
  const b=await open()
  for(const i of b.wires){let m=play(b,moves)[i];while(m!==b.goal[i]){if(await p.locator('.en-result').isVisible())return;await p.getByRole('button',{name:label(b,i)}).click();m=turn(m);await p.waitForTimeout(15)}}
 }
 await p.goto(root+'/de-che-nang-luong');await shot('m-start');await enter()
 await btn(/Pin mặt trời cấp 1 ô 1/).waitFor();await shot('m-home')
 await tab('Nối điện');await shot('m-places');await btn(/Khu phố/).click();await p.locator('.en-board').waitFor();await shot('m-wire')
 const b=await open(),one=p.getByRole('button',{name:label(b,b.wires[0])}),size=await one.evaluate(e=>e.getBoundingClientRect().height)
 assert.ok(size>=44,'Ô dây cao '+size)
 // Gợi ý chỉ đúng một ô, lùi lại được, tải lại trang vẫn giữ các lần xoay.
 await btn(/Gợi ý 1/).click();await p.locator('.en-hint').waitFor();await shot('m-hint');assert.ok(await btn(/Gợi ý 0/).isDisabled())
 await one.click();await p.getByText('xoay 1 lần').waitFor();await btn('↩ Lùi').click();await p.getByText('xoay 0 lần').waitFor()
 await one.focus();await p.keyboard.press('Enter');await p.getByText('xoay 1 lần').waitFor()
 await p.reload();await enter();await p.getByText('xoay 1 lần').waitFor();assert.ok(await btn(/Gợi ý 0/).isDisabled())
 await solve([b.wires[0]]);await p.getByText('Cả khu đã sáng đèn!').waitFor();await shot('m-result')
 await btn(/^Nhận .* xu/).click();await btn(/Khu phố/).waitFor()
 const first=await sync();assert.ok(first.g.coins>0);assert.equal(first.g.lit,1);assert.ok(first.g.spark>=5)
 // Mở chín trò kia để có khu cần nối và chỗ nhận điện.
 for(const k of ['farm','factory','freight','bistro','market','port','tailor','recycle','town'])await api(k+'/sync')
 edit('energies',g=>{const c=g.at;g.xp=340;g.coins+=1600;g.cell=1000;g.spark=130;g.lamps=[0,1,3,5];g.up.cell=2;g.fuel=150
  g.plants=[['sun',1],['wind',2],['bio',1],['water',3],['sun',3],['wind',1],['earth',2],null].map(v=>v&&{kind:v[0],lv:v[1],clean:c});g.plants.push(null);g.plants[1].clean=c-4*3600000})
 edit('farms',g=>{g.xp=90;g.bag[0]=9});edit('markets',g=>{g.customers=12});edit('recycles',g=>{g.raw[0]=12;g.loads=4})
 await p.setViewportSize({width:1250,height:820});await p.reload();await enter();await btn(/Nối điện, \d+ khu đang chờ/).waitFor();await shot('d-home')
 await btn(/Cối xay gió cấp 2 ô 2, bám bụi/).dispatchEvent('click');await btn('🧽 Lau bụi').click();await p.getByText(/Đã lau sạch cối xay gió/).waitFor()
 await btn('Đất trống ô 8').click();await shot('d-build');await p.locator('.en-line',{hasText:'Cối xay gió'}).getByRole('button').click();await p.getByText('Đã xây cối xay gió.').waitFor()
 await btn(/^Nâng cấp · /).click();await p.getByText('Đã nâng cối xay gió lên cấp 2.').waitFor()
 await btn('Gỡ').click();await p.locator('dialog[open] .primary').click();await p.getByText(/Đã gỡ cối xay gió/).waitFor()
 // Khu cấp cao có vũng nước.
 await tab('Nối điện');await shot('d-places');await btn(/Siêu thị 2 khu/).click();await p.locator('.en-board').waitFor();await shot('d-wire')
 await solve();await p.getByText('Cả khu đã sáng đèn!').waitFor();await shot('d-result');await btn(/^Nhận .* xu/).click();await btn(/Siêu thị 1 khu/).waitFor()
 await tab('Bán điện');await shot('d-sell')
 await p.getByRole('spinbutton',{name:'Số điện bán'}).fill('10');await btn(/^Bán · /).click();await p.getByText(/Đã bán 10 số điện/).waitFor()
 await btn('Giao').click();await p.getByText(/trả \d+ xu/).waitFor()
 edit('energies',g=>{g.cell=1700});await p.reload();await enter();await tab('Chuỗi');await shot('d-chain')
 await btn(/số điện cho Nông trại/).click();await p.getByText(/Nông trại nhận 12 số điện/).waitFor();assert.equal((await api('farm/sync')).farm.power,8)
 await btn(/Ủ 12 phần rác/).click();await p.getByText('Đã ủ được 6 bánh nhiên liệu.').waitFor()
 await btn(/Ủ 8 phần · được 4/).click();await p.getByText('Đã ủ được 4 bánh nhiên liệu.').waitFor()
 await btn(/Mua 5 bánh/).click();await p.getByText('Đã mua 5 bánh nhiên liệu.').waitFor()
 await tab('Phố đèn');await shot('d-street');await p.locator('.en-line',{hasText:'Đài phun nước'}).getByRole('button').click();await p.getByText('Đã thắp đài phun nước sáng.').waitFor()
 await tab('Nâng cấp');await p.locator('.en-line',{hasText:'Dây điện tốt'}).getByRole('button').click();await p.getByText('Đã nâng cấp dây điện tốt.').waitFor();await shot('d-up')
 // Đêm: tua giờ máy chủ tới lúc trời tối.
 const slot=600000,t=Math.floor(Date.now()/slot);let k=1;while((t+k)%6!==4)k++
 skip+=(t+k)*slot-Date.now()+5000;await p.reload();await enter();await p.getByText(/🌙/).first().waitFor();await shot('d-night')
 // Đổi sang Nhanh tay, có đồng hồ.
 await btn(/Đổi chế độ/).click();await p.locator('dialog[open] .primary').click()
 await btn('⚡ Nhanh tay').click();await enter();await tab('Nối điện');await btn(/Khu phố/).click()
 await p.locator('.en-time').waitFor();await p.evaluate(()=>document.documentElement.dataset.theme='dark');await shot('d-fast-dark')
 await p.setViewportSize({width:375,height:667});await shot('m-fast-dark')
 assert.ok(await p.locator('.en-tools').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1),'Bảng dây phải nằm trọn trong màn hình')
 assert.ok(await p.locator('.en-cell').first().evaluate(e=>e.getBoundingClientRect().height)>=43,'Ô dây quá nhỏ')
 await btn('Để sau').click();await p.locator('dialog[open] .primary').click();await btn(/Khu phố/).waitFor()
 for(const [name,file] of [['Nhà máy','m-home-dark'],['Nối điện','m-places-dark'],['Bán điện','m-sell'],['Chuỗi','m-chain'],['Phố đèn','m-street'],['Nâng cấp','m-up']]){await tab(name);await shot(file)}
 await p.evaluate(()=>document.documentElement.dataset.theme='light')
 await btn('Cách chơi').click();await p.getByText(/Từ cấp 3 có vũng nước/).waitFor({state:'attached'});await shot('m-guide')
 for(const [path,name] of [['nong-trai-vui-ve','x-farm'],['thi-tran-hanh-phuc','x-town']]){
  await p.goto(root+'/'+path);const go=btn(/Bắt đầu chơi/);if(await go.waitFor({timeout:1500}).then(()=>1,()=>0))await go.click();await p.waitForTimeout(700);await shot(name)
 }
 assert.deepEqual(errors,[])
 console.log('Energy OK')
 }catch(e){console.error(errors);if(out&&browser.contexts()[0]?.pages()[0])await browser.contexts()[0].pages()[0].screenshot({path:out+'/fail.png'});throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
