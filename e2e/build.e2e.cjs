const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const out=process.env.SHOT
// Đồng hồ máy chủ tua nhanh được để khỏi chờ thợ.
const real=Date.now
let skip=0
Date.now=()=>real()+skip
async function run(){
 const {plan}=await import('../frontend/src/games/build/rules.mjs')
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
 const btn=name=>p.getByRole('button',{name}).first(),tab=name=>p.getByRole('radio',{name,exact:true}).click(),text=t=>p.getByText(t).first().waitFor()
 const shot=async name=>{
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Cuộn ngang: '+name)
  if(out){await p.waitForTimeout(500);await p.screenshot({path:out+'/'+name+'.png'})}
 }
 const api=(path,body={})=>p.evaluate(([path,body])=>fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()),[path,body])
 const sync=()=>api('build/sync'),enter=()=>btn(/Bắt đầu chơi/).click(),again=async()=>{await p.reload();await enter();await p.locator('.cx-top').waitFor()}
 const edit=(table,change)=>{const row=db.prepare('SELECT owner,data FROM '+table).get(),g=JSON.parse(row.data);change(table==='markets'?g.g:g);db.prepare('UPDATE '+table+' SET data=?,version=version+1 WHERE owner=?').run(JSON.stringify(g),row.owner)}
 const later=async m=>{skip+=m*60000;await again()}
 const cell=(q,i)=>btn(new RegExp('^Ô hàng '+(Math.floor(i/q.n)+1)+' cột '+(i%q.n+1)+','))
 const drawing=async()=>{const {g}=await sync();return plan(g.sites.find(s=>s.id===g.open.id).draft)}
 const fill=async(q,from=q.best.map(()=>0))=>{for(const [i,h] of q.best.entries())for(let k=from[i];k<h;k++)await cell(q,i).click()}
 await p.goto(root+'/cong-ty-xay-dung');await shot('m-start');await enter()
 await btn('Lô đất trống 1').waitFor();await shot('m-home')
 await tab('Nhận việc');await shot('m-jobs');await btn('Khởi công cỡ nhỏ').click();await text('Đội thợ đã bắt đầu làm móng.')
 await tab('Xây nhà');await shot('m-base');await later(3);await btn(/Nhà chòi · cỡ nhỏ, chờ bạn dựng khối/).dispatchEvent('click')
 await p.locator('.cx-board').waitFor();await shot('m-plan')
 const q=await drawing(),i=q.best.findIndex(h=>h)
 const size=await cell(q,i).evaluate(e=>e.getBoundingClientRect().height);assert.ok(size>=44,'Ô cao '+size)
 // Gợi ý một ô, thêm bớt, lùi, bàn phím, để sau rồi mở lại vẫn còn khối.
 await btn(/Gợi ý, còn 1/).click();await p.locator('.cx-hint').waitFor();await shot('m-hint');assert.ok(await btn(/Gợi ý, còn 0/).isDisabled())
 await cell(q,i).click();await text(/^1 khối ·/);await btn('➖ Bớt').click();await cell(q,i).click();await text(/^0 khối ·/)
 await btn('Lùi một bước').click();await text(/^1 khối ·/);await btn('➕ Thêm').click()
 await cell(q,i).focus();await p.keyboard.press('-');await text(/^0 khối ·/);await p.keyboard.press('Enter');await text(/^1 khối ·/)
 await btn('Để sau').click();await btn('📐 Dựng khối').click();await text(/^1 khối ·/);assert.ok(await btn(/Gợi ý, còn 0/).isDisabled())
 await fill(q,q.best.map((_,k)=>Number(k===i)));await btn(/⭐⭐⭐ Dựng nhà/).waitFor();await shot('m-won')
 await btn(/Dựng nhà/).click();await text(/3 sao · khối nhà đã dựng xong/);await shot('m-trim')
 await later(3);await shot('m-done');await btn(/^Nhận \d+ xu/).click();await text(/Đã bàn giao nhà chòi/)
 const first=await sync();assert.ok(first.g.coins>0);assert.equal(first.g.built,1)
 // Mở mười trò kia, công ty cấp cao, nhiều công trình ở đủ giai đoạn.
 for(const k of ['farm','factory','freight','bistro','market','port','tailor','recycle','energy','town'])await api(k+'/sync')
 edit('farms',g=>{g.xp=90});edit('markets',g=>{g.customers=12});edit('recycles',g=>{g.bag[34]=3;g.bag[32]=1;g.loads=5})
 const now=Date.now()
 edit('builders',g=>{g.xp=520;g.coins+=2500;g.up.store=2;g.up.team=2;g.bag=[90,90,60,60,60];g.album={home0:3,farm0:3,farm1:2,farm2:3,port1:3,market2:1,town0:3,energy1:2}
  const s=(id,source,size,step,ms,more)=>({id,source,size,used:[2,2,1,1,1],step,at:now-60000,until:now+ms,draft:{seed:id*99,size,trees:size+1},...more})
  g.sites=[s(91,'farm',2,'base',-1),s(92,'port',1,'trim',300000,{stars:2}),s(93,'market',2,'trim',-1,{stars:3,who:1}),s(94,'town',0,'base',90000)]})
 await p.setViewportSize({width:1250,height:820});await again();await btn(/Hải đăng · cỡ vừa, đang sơn/).waitFor();await shot('d-home')
 await btn(/Gian hàng · cỡ lớn, xong/).dispatchEvent('click');await text(/Đã bàn giao gian hàng/)
 await btn(/Chuồng gà · cỡ lớn, chờ/).dispatchEvent('click');await p.locator('.cx-board').waitFor()
 const big=await drawing();await shot('d-plan');await fill(big);await shot('d-won')
 // Chuột phải bớt một khối, đặt thừa thì mất sao.
 const k=big.best.findIndex(h=>h);await cell(big,k).click({button:'right'});await p.locator('.cx-note').waitFor();await cell(big,k).click();await btn(/⭐⭐⭐ Dựng nhà/).click();await text(/đã dựng xong/)
 await tab('Nhận việc');await btn(/Siêu thị 2 đơn/).click();await shot('d-jobs');await btn('Khởi công cỡ vừa').click();await text('Đội thợ đã bắt đầu làm móng.')
 edit('builders',g=>{g.sites.pop()});await again();await tab('Nhận việc');await btn('Nhận thầu').click();await text(/Trúng thầu!/)
 await tab('Vật liệu');await shot('d-shop');await btn('Mua 5 gỗ').click();await text('Đã mua 5 gỗ.')
 await p.locator('.cx-line',{hasText:'1 món đổi 8 gạch'}).getByRole('button').click();await text('Đã nhận 8 phần vật liệu từ Nhà máy tái chế.')
 await tab('Chuỗi');await shot('d-chain')
 for(const [name,key] of [['Nông trại','farm'],['Siêu thị','market']]){await btn('Xây thêm tầng cho '+name).click();await text(new RegExp(name+' có thêm tầng 1'));assert.equal((await sync()).floors[key],1)}
 await tab('Khu mẫu');await shot('d-album')
 await tab('Nâng cấp');await p.locator('.cx-line',{hasText:'Cần cẩu'}).getByRole('button').click();await text('Đã nâng cấp cần cẩu.');await shot('d-up')
 // Nhanh tay, giao diện tối, bản vẽ 5×5 trên điện thoại nhỏ.
 edit('builders',g=>{g.sites=[{id:95,source:'port',size:2,used:[2,2,1,1,1],step:'base',at:0,until:1,draft:{seed:77,size:2,trees:3}}]})
 await again();await btn(/Đổi chế độ/).click();await p.locator('dialog[open] .primary').click();await btn('⚡ Nhanh tay').click();await enter();await btn('📐 Dựng khối').click()
 await p.locator('.cx-time').waitFor();await p.evaluate(()=>document.documentElement.dataset.theme='dark');await shot('d-fast-dark')
 await p.setViewportSize({width:375,height:667});await shot('m-fast-dark')
 const fast=await drawing(),box=await cell(fast,fast.best.findIndex(h=>h)).evaluate(e=>e.getBoundingClientRect().height);assert.ok(box>=43,'Ô 5×5 cao '+box)
 assert.ok(await p.locator('.cx-note').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1),'Bản vẽ phải nằm trọn trong màn hình')
 await btn('Để sau').click();await btn('📐 Dựng khối').waitFor()
 for(const [name,file] of [['Xây nhà','m-home-dark'],['Nhận việc','m-jobs-dark'],['Vật liệu','m-shop'],['Chuỗi','m-chain'],['Khu mẫu','m-album'],['Nâng cấp','m-up']]){await tab(name);await shot(file)}
 await p.evaluate(()=>document.documentElement.dataset.theme='light')
 await btn('Cách chơi').click();await p.getByText(/Ô có cây không xây được/).waitFor({state:'attached'});await shot('m-guide')
 for(const [path,name] of [['nong-trai-vui-ve','x-farm'],['thi-tran-hanh-phuc','x-town']]){
  await p.goto(root+'/'+path);const go=btn(/Bắt đầu chơi/);if(await go.waitFor({timeout:1500}).then(()=>1,()=>0))await go.click();await p.waitForTimeout(700);await shot(name)
 }
 assert.deepEqual(errors,[])
 console.log('Build OK')
 }catch(e){console.error(errors);if(out&&browser.contexts()[0]?.pages()[0])await browser.contexts()[0].pages()[0].screenshot({path:out+'/fail.png'});throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
