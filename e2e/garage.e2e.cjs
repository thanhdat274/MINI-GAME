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
 const {plan,draftOf}=await import('../frontend/src/games/garage/rules.mjs')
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
 const sync=()=>api('garage/sync'),enter=()=>btn(/Bắt đầu chơi/).click(),again=async()=>{await p.reload();await enter();await p.locator('.gx-top').waitFor()}
 const edit=(table,change)=>{const row=db.prepare('SELECT owner,data FROM '+table).get(),g=JSON.parse(row.data);change(table==='markets'?g.g:g);db.prepare('UPDATE '+table+' SET data=?,version=version+1 WHERE owner=?').run(JSON.stringify(g),row.owner)}
 const later=async m=>{skip+=m*60000;await again()}
 const box=async()=>plan(draftOf((await sync()).g)),names=['nhỏ','vừa','lớn']
 const peg=k=>btn(new RegExp('^Trục '+(k+1)+'[,:]'))
 const put=async v=>{await btn(new RegExp('^Bánh '+names[v.s]+',')).click();await peg(v.peg).click()}
 const fill=async list=>{for(const v of list)await put(v)}
 const fits=async name=>{await p.waitForTimeout(500);assert.ok(await p.locator('.gx-plan>.gx-desk').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1),'Hộp máy tràn màn hình: '+name)}
 await p.goto(root+'/gara-o-to');await shot('m-start');await enter()
 await btn('Khoang trống 1').waitFor();await shot('m-home')
 await tab('Nhận xe');await shot('m-jobs');await btn('Nhận xe sửa nhẹ').click();await text('Xe máy nhà đã vào khoang. Mở nắp máy thôi!')
 await tab('Xưởng');await shot('m-fix');await btn(/Xe máy nhà · sửa nhẹ, chờ bạn lắp/).dispatchEvent('click')
 await p.locator('.gx-board').waitFor();await shot('m-box');await fits('m-box')
 const q=await box(),first=q.sol[0]
 assert.ok(await p.locator('.gx-board').evaluate(e=>e.getBoundingClientRect().width)>300)
 const touch=await peg(0).evaluate(e=>e.getBoundingClientRect().height);assert.ok(touch>=44,'Trục cao '+touch)
 assert.ok(await btn('Chưa nổ máy được').isDisabled())
 // Gợi ý, lắp, gỡ, lùi, bàn phím, để sau rồi mở lại vẫn còn bánh.
 await btn(/Gợi ý, còn 1/).click();await p.locator('.gx-hint').waitFor();await shot('m-hint');assert.ok(await btn(/Gợi ý, còn 0/).isDisabled())
 const on=new RegExp('^Trục '+(first.peg+1)+', đang lắp bánh '+names[first.s]),off=new RegExp('^Trục '+(first.peg+1)+', trống')
 await peg(first.peg).click();await btn(on).waitFor();await peg(first.peg).click();await btn(off).waitFor()
 await btn('↩ Lùi').click();await btn(on).waitFor()
 await peg(first.peg).focus();await p.keyboard.press('Enter');await btn(off).waitFor();await p.keyboard.press(' ');await btn(on).waitFor()
 const spin=()=>p.locator('.gx-board g[transform*=rotate]').first().getAttribute('transform'),one=await spin();await p.waitForTimeout(300);assert.notEqual(await spin(),one,'Bánh răng phải quay')
 await btn('Để sau').click();await btn('⚙️ Mở máy').click();await btn(on).waitFor()
 await btn('🔄 Gỡ hết').click();await fill(q.sol.filter(v=>!v.branch));await btn(/^⭐ Đậy nắp/).waitFor();await fill(q.sol.filter(v=>v.branch));await btn(/⭐⭐⭐ Đậy nắp/).waitFor();await shot('m-won')
 await btn(/Đậy nắp/).click();await text(/3 sao · xe đã nổ máy/);await shot('m-dry')
 await later(3.2);await shot('m-done');await btn(/^Nhận \d+ xu/).click();await text(/Đã trả xe máy nhà/)
 const r=await sync();assert.ok(r.g.coins>0);assert.equal(r.g.fixed,1)
 // Mở mười một trò kia, gara cấp cao, xe ở đủ giai đoạn.
 for(const k of ['farm','factory','freight','bistro','market','port','tailor','recycle','energy','build','town'])await api(k+'/sync')
 edit('farms',g=>{g.xp=90});edit('markets',g=>{g.customers=12});edit('recycles',g=>{g.bag[32]=3;g.bag[33]=1;g.loads=5});edit('builders',g=>{g.built=5})
 const now=Date.now(),c=(id,source,size,step,ms,more)=>({id,source,size,used:[2,2,1,1,1],step,at:now-60000,until:now+ms,draft:{seed:id*99,size},...more})
 edit('garages',g=>{g.xp=520;g.coins+=3500;g.up.store=2;g.up.bay=2;g.bag=[90,90,60,60,60];g.old={0:{step:3,paint:5,decal:1},1:{step:2,paint:2,decal:0,until:now-1},2:{step:1,paint:5,decal:0},3:{step:3,paint:4,decal:2},4:{step:2,paint:4,decal:0,until:now+300000}}
  g.cars=[c(91,'freight',2,'fix',0),c(92,'town',1,'dry',300000,{stars:2}),c(93,'bistro',2,'dry',-1,{stars:3,who:1}),c(94,'farm',0,'fix',0)]})
 await p.setViewportSize({width:1250,height:820});await again();await btn(/Xe buýt · sửa vừa, đang rửa/).waitFor();await shot('d-home')
 await btn(/Xe bán phở · sửa nặng, xong/).dispatchEvent('click');await text(/Đã trả xe bán phở/)
 await btn(/Xe tải · sửa nặng, chờ/).dispatchEvent('click');await p.locator('.gx-board').waitFor();await shot('d-box')
 const big=await box();await fill(big.sol);await btn(/⭐⭐⭐ Đậy nắp/).waitFor();await shot('d-won');await btn(/Đậy nắp/).click();await text(/xe đã nổ máy/)
 await tab('Nhận xe');await btn(/Siêu thị 2 xe/).click();await shot('d-jobs');await btn('Nhận xe sửa vừa').click();await text(/Xe giao hàng đã vào khoang/)
 edit('garages',g=>{g.cars.pop()});await again();await tab('Nhận xe');await btn('Kéo xe về').click();await text(/Đã kéo xe về!/)
 await tab('Đồ nghề');await shot('d-shop');await btn('Mua 5 ốc vít').click();await text('Đã mua 5 ốc vít.')
 await p.locator('.gx-line',{hasText:'1 món đổi 4 nhông xích'}).getByRole('button').click();await text('Đã nhận 4 phần đồ nghề từ Nhà máy tái chế.')
 await tab('Chuỗi')
 for(const [name,key] of [['Nông trại','farm'],['Thị trấn','town'],['Xây dựng','build'],['Vận chuyển','freight'],['Cảng biển','port'],['Nhà máy','factory']]){await btn('Bảo dưỡng cho '+name).click();await text(new RegExp('Đã bảo dưỡng '+name));const v=await sync();assert.ok(v.care[key]>v.now+2.9*3600000,key)}
 await shot('d-chain')
 // Xe cổ: mua, sửa máy, gò vỏ, sơn màu.
 await tab('Xe cổ');await shot('d-old');await btn('Sơn xe ba bánh').click();await btn('Tím mộng').click();await btn('Sao').click();await shot('d-paint');await btn('🎨 Phun sơn').click();await text(/Xe ba bánh đã vào phòng trưng bày/)
 await btn('Gò vỏ xe bán kem').click();await text('Thợ đang gò lại vỏ xe.')
 await btn('Mua xe cứu hỏa cổ').click();await text(/Đã kéo xe cứu hỏa cổ/);await btn('Mở máy xe cứu hỏa cổ').click();await fill((await box()).sol);await btn('⭐⭐⭐ Đậy nắp máy').click();await text(/máy xe cổ đã nổ giòn/);await btn('Gò vỏ xe cứu hỏa cổ').waitFor()
 await tab('Nâng cấp');await p.locator('.gx-line',{hasText:'Buồng sấy'}).getByRole('button').click();await text('Đã nâng cấp buồng sấy.');await shot('d-up')
 // Nhanh tay, giao diện tối, hộp máy lớn nhất trên điện thoại nhỏ.
 edit('garages',g=>{g.cars=[{id:95,source:'port',size:2,used:[2,2,1,1,1],step:'fix',at:0,draft:{seed:77,size:2}}]})
 await again();await btn(/Đổi chế độ/).click();await p.locator('dialog[open] .primary').click();await btn('⚡ Nhanh tay').click();await enter();await btn('⚙️ Mở máy').click()
 await p.locator('.gx-time').waitFor();await p.evaluate(()=>document.documentElement.dataset.theme='dark');await shot('d-fast-dark')
 await p.setViewportSize({width:375,height:667});await shot('m-fast-dark');await fits('m-fast-dark')
 const wide=await peg(0).evaluate(e=>e.getBoundingClientRect().height);assert.ok(wide>=43,'Trục hộp lớn cao '+wide)
 await btn('Để sau').click();await btn('⚙️ Mở máy').waitFor()
 for(const [name,file] of [['Xưởng','m-home-dark'],['Nhận xe','m-jobs-dark'],['Đồ nghề','m-shop'],['Chuỗi','m-chain'],['Xe cổ','m-old'],['Nâng cấp','m-up']]){await tab(name);await shot(file)}
 await p.evaluate(()=>document.documentElement.dataset.theme='light')
 await btn('Cách chơi').click();await p.getByText(/Ba bánh chạm nhau thành vòng/).waitFor({state:'attached'});await shot('m-guide')
 for(const [path,name] of [['nong-trai-vui-ve','x-farm'],['cong-ty-xay-dung','x-build'],['van-chuyen-hang-hoa','x-freight'],['quan-ly-cang-bien','x-port'],['quan-ly-nha-may-che-bien','x-factory'],['thi-tran-hanh-phuc','x-town']]){
  await p.goto(root+'/'+path);const go=btn(/Bắt đầu chơi/);if(await go.waitFor({timeout:1500}).then(()=>1,()=>0))await go.click();await p.waitForTimeout(700);await shot(name)
 }
 await p.setViewportSize({width:1250,height:820});await p.goto(root+'/?nhom=mo-phong');const card=p.getByText('Gara ô tô').first();await card.scrollIntoViewIfNeeded();await shot('x-home')
 assert.deepEqual(errors,[])
 console.log('Garage OK')
 }catch(e){console.error(errors);if(out&&browser.contexts()[0]?.pages()[0])await browser.contexts()[0].pages()[0].screenshot({path:out+'/fail.png'});throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
