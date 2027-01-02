const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const out=process.env.SHOT
// Đồng hồ máy chủ tua nhanh được để khỏi chờ sơn khô.
const real=Date.now
let skip=0
Date.now=()=>real()+skip
async function run(){
 const {plan,draftOf}=await import('../frontend/src/games/furniture/rules.mjs')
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
 const sync=()=>api('furniture/sync'),enter=()=>btn(/Bắt đầu chơi/).click(),again=async()=>{await p.reload();await enter();await p.locator('.fu-top').waitFor()}
 const edit=(table,change)=>{const row=db.prepare('SELECT owner,data FROM '+table).get(),g=JSON.parse(row.data);change(table==='markets'?g.g:g);db.prepare('UPDATE '+table+' SET data=?,version=version+1 WHERE owner=?').run(JSON.stringify(g),row.owner)}
 const later=async m=>{skip+=m*60000;await again()}
 const board=async()=>plan(draftOf((await sync()).g))
 const cell=(x,y)=>p.locator(`.fu-cell[aria-label^="Hàng ${y+1} cột ${x+1}"]`),mid=async(x,y)=>{const b=await cell(x,y).boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
 const ok=()=>p.locator('.fu-cell[aria-label$="miếng đúng"]').count()
 // Kéo từ góc này sang góc kia, hoặc chạm hai góc.
 const drag=async([x,y,w,h])=>{const a=await mid(x,y),b=await mid(x+w-1,y+h-1);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:4});await p.mouse.up()}
 const taps=async([x,y,w,h])=>{await cell(x,y).click();await cell(x+w-1,y+h-1).click()}
 const fill=async(q,by=drag)=>{if(await btn('🔄 Gỡ hết').isEnabled())await btn('🔄 Gỡ hết').click();for(const r of q.sol)await by(r)}
 // Đổi cỡ màn hình xong trang còn co lại một nhịp nên đợi tối đa 3 giây.
 const fits=name=>p.waitForFunction(()=>document.querySelector('.fu-plan>.fu-desk').getBoundingClientRect().bottom<=innerHeight+1,null,{timeout:3000}).catch(()=>assert.fail('Tấm gỗ tràn màn hình: '+name))
 const big=async(name,least=44)=>{const b=await cell(0,0).boundingBox();assert.ok(b.width>=least&&b.height>=least,'Ô gỗ '+name+' '+b.width+'×'+b.height)}
 await p.goto(root+'/xuong-noi-that');await shot('m-start');await enter()
 await btn('Bàn trống 1').waitFor();await shot('m-home')
 await tab('Đơn hàng');await shot('m-jobs');await btn('Nhận bộ nhỏ').click();await text('Ghế cũ của khách đã lên bàn mộc. Xẻ gỗ thôi!')
 await tab('Xưởng');await shot('m-saw');await btn(/Ghế cũ của khách · bộ nhỏ, chờ bạn/).dispatchEvent('click')
 await p.locator('.fu-board').waitFor();await shot('m-board');await fits('m-board');await big('nhỏ')
 const q=await board(),r=q.sol.find(r=>r[2]*r[3]>1),area=r[2]*r[3]
 assert.ok(await btn('Còn '+q.count+' miếng chưa đúng').isDisabled())
 // Gợi ý, gỡ, lùi, bàn phím, để sau rồi mở lại vẫn còn miếng đã xẻ.
 await btn(/Gợi ý, còn 1/).click();await p.locator('.fu-hint').waitFor();await shot('m-hint');assert.ok(await btn(/Gợi ý, còn 0/).isDisabled())
 await btn('🔄 Gỡ hết').click();assert.equal(await ok(),0);await drag(r);assert.equal(await ok(),area)
 await cell(r[0],r[1]).click();assert.equal(await ok(),0);await btn('↩ Lùi').click();assert.equal(await ok(),area)
 await cell(r[0],r[1]).focus();await p.keyboard.press('Enter');assert.equal(await ok(),0)
 await p.keyboard.press('Enter');await cell(r[0]+r[2]-1,r[1]+r[3]-1).focus();await p.keyboard.press(' ');assert.equal(await ok(),area)
 const a=await mid(0,0),b=await mid(1,2);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:3});await shot('m-drag');await text('2×3 = 6');await p.mouse.up();await btn('↩ Lùi').click()
 await btn('Để sau').click();await btn('🪚 Xẻ gỗ').click();await p.locator('.fu-board').waitFor();assert.equal(await ok(),area)
 await fill(q,taps);await btn(/⭐⭐⭐ Lắp ráp/).waitFor();await shot('m-won')
 await btn(/⭐⭐⭐ Lắp ráp/).click();await text(/3 sao · đã lắp ráp/);await shot('m-dry')
 await later(4.2);await shot('m-done');await btn(/^Nhận \d+ xu/).click();await text(/Đã giao ghế cũ của khách/)
 const first=await sync();assert.ok(first.g.coins>0);assert.equal(first.g.crafted,1)
 // Mở mười ba trò kia, xưởng cấp cao, đơn ở đủ giai đoạn.
 for(const k of ['farm','factory','freight','bistro','market','port','tailor','recycle','energy','build','garage','airport','town'])await api(k+'/sync')
 edit('farms',g=>{g.xp=90});edit('markets',g=>{g.customers=12});edit('recycles',g=>{g.bag[32]=3;g.loads=5});edit('garages',g=>{g.fixed=5})
 const now=Date.now(),c=(id,source,size,step,ms,more)=>({id,source,size,used:[4,1,2,1,1],step,at:now-60000,until:now+ms,draft:{seed:id*99,size},...more})
 edit('furnitures',g=>{g.xp=1100;g.coins+=4500;g.up.store=3;g.up.bench=2;g.bag=[190,90,120,90,90];g.models={0:{step:3,paint:0,decal:1,stars:3},1:{step:2,paint:7,decal:0,until:now-1},2:{step:1,paint:7,decal:0},3:{step:3,paint:3,decal:2},4:{step:2,paint:7,decal:0,until:now+300000},5:{step:3,paint:5,decal:4}}
  g.jobs=[c(91,'freight',2,'saw',0),c(92,'town',1,'dry',300000,{stars:2}),c(93,'tailor',2,'dry',-1,{stars:3,who:1}),c(94,'airport',0,'dry',90000,{stars:3})]})
 await p.setViewportSize({width:1250,height:820});await again();await btn(/Ghế công viên · bộ vừa, đang khô/).waitFor();await shot('d-home')
 await btn(/Tủ treo áo · bộ lớn, đã xong/).dispatchEvent('click');await text(/Đã giao tủ treo áo/)
 await btn(/Giường nghỉ tài xế · bộ lớn, chờ/).dispatchEvent('click');await p.locator('.fu-board').waitFor();await shot('d-board')
 await fill(await board());await btn(/⭐⭐⭐ Lắp ráp/).waitFor();await shot('d-won');await fits('d-won');await btn(/Lắp ráp/).click();await text(/đã lắp ráp/)
 await tab('Đơn hàng');await btn(/Siêu thị 2 đơn/).click();await shot('d-jobs');await btn('Nhận bộ vừa').click();await text(/Kệ trưng hàng đã lên bàn mộc/)
 edit('furnitures',g=>{g.jobs.pop()});await again();await tab('Đơn hàng');await btn(/^Nhận đơn riêng/).click();await text(/Đã nhận đơn đặc biệt!/)
 await tab('Vật liệu');await shot('d-shop');await btn('Mua 5 gỗ').click();await text('Đã mua 5 gỗ.')
 await p.locator('.fu-line',{hasText:'1 món đổi 6 ốc vít'}).getByRole('button').click();await text('Đã nhận 6 phần vật liệu từ Nhà máy tái chế.')
 // Bày một món ở cả mười ba trò rồi thu tiền thuê khi trò đó làm việc.
 await tab('Bày biện')
 for(const [name,key] of [['Nông trại','farm'],['Nhà máy','factory'],['Vận chuyển','freight'],['Nhà hàng','bistro'],['Siêu thị','market'],['Cảng biển','port'],['Xưởng may','tailor'],['Tái chế','recycle'],['Năng lượng','energy'],['Xây dựng','build'],['Gara','garage'],['Sân bay','airport'],['Thị trấn','town']]){await p.locator('.fu-places button',{hasText:name}).click();await p.getByRole('button',{name:new RegExp('^Bày .* ở '+name+'$')}).click();await text(/^Đã bày /);assert.equal((await sync()).g.decor[key].n,1,key);await p.waitForTimeout(60)}
 await p.locator('.fu-places button',{hasText:'Gara'}).click();await btn(/^Bày .* ở Gara$/).click();await p.waitForFunction(()=>document.querySelector('.fu-till').textContent.includes('14/39'));await shot('d-decor')
 edit('garages',g=>{g.fixed=9});await again();await tab('Bày biện');await btn('Thu 18 xu').click();await text('Đã thu 18 xu tiền thuê nội thất.')
 // Mẫu đẹp: mở, xẻ gỗ, dán keo, sơn.
 await tab('Mẫu đẹp');await shot('d-models');await btn('Sơn Đèn mặt trăng').click();await btn('Vàng nắng').click();await btn('Sao').click();await shot('d-paint');await btn('🎨 Sơn và trưng bày').click();await text(/Đèn mặt trăng đã vào phòng trưng bày/)
 await btn('Dán keo Sofa đám mây').click();await text('Sofa đám mây đã dán keo, chờ khô.')
 await btn('Mở mẫu Giường thuyền').click();await text('Đã mở mẫu Giường thuyền.');await btn('Xẻ gỗ Giường thuyền').click();await p.locator('.fu-board').waitFor();await fill(await board());await btn('⭐⭐⭐ Xẻ xong').click();await text(/chờ dán keo/);await btn('Dán keo Giường thuyền').waitFor()
 await tab('Nâng cấp');await p.locator('.fu-line',{hasText:'Quạt hong khô'}).getByRole('button').click();await text('Đã nâng cấp quạt hong khô.');await shot('d-up')
 // Nhanh tay, giao diện tối, tấm gỗ lớn nhất trên điện thoại nhỏ.
 edit('furnitures',g=>{g.jobs=[{id:95,source:'port',size:2,used:[2,2,1,1,1],step:'saw',at:0,draft:{seed:77,size:2}}]})
 await again();await btn(/Đổi chế độ/).click();await p.locator('dialog[open] .primary').click();await btn('⚡ Nhanh tay').click();await enter();await btn('🪚 Xẻ gỗ').click()
 await p.locator('.fu-time').waitFor();await p.evaluate(()=>document.documentElement.dataset.theme='dark');await shot('d-fast-dark')
 await p.setViewportSize({width:375,height:667});await shot('m-fast-dark');await fits('m-fast-dark');await p.waitForTimeout(300);await big('lớn',43)
 await fill(await board());await btn(/⭐⭐⭐ Lắp ráp/).waitFor();await shot('m-big-won')
 await btn('Để sau').click();await btn('🪚 Xẻ gỗ').waitFor()
 for(const [name,file] of [['Xưởng','m-home-dark'],['Đơn hàng','m-jobs-dark'],['Vật liệu','m-shop'],['Bày biện','m-decor'],['Mẫu đẹp','m-models'],['Nâng cấp','m-up']]){await tab(name);await shot(file)}
 await p.evaluate(()=>document.documentElement.dataset.theme='light')
 await btn('Cách chơi').click();await p.getByText(/Tìm số lớn nằm sát mép/).waitFor({state:'attached'});await shot('m-guide')
 // Mỗi trò hiện dòng nội thất đã bày.
 for(const [path,name] of [['nong-trai-vui-ve','farm'],['quan-ly-nha-may-che-bien','factory'],['van-chuyen-hang-hoa','freight'],['nha-hang-hanh-phuc','bistro'],['quan-ly-sieu-thi','market'],['quan-ly-cang-bien','port'],['xuong-may-hanh-phuc','tailor'],['nha-may-tai-che','recycle'],['de-che-nang-luong','energy'],['cong-ty-xay-dung','build'],['gara-o-to','garage'],['quan-ly-san-bay','airport'],['thi-tran-hanh-phuc','town']]){
  await p.goto(root+'/'+path);const go=btn(/Bắt đầu chơi/);if(await go.waitFor({timeout:2500}).then(()=>1,()=>0))await go.click();await p.waitForTimeout(600);await shot('x-'+name);if(process.env.NOTE)console.log(name,await p.getByText('🪑').count())
 }
 await p.setViewportSize({width:1250,height:820});await p.goto(root+'/?nhom=mo-phong');const card=p.getByText('Xưởng nội thất').first();await card.scrollIntoViewIfNeeded();await shot('x-home')
 assert.deepEqual(errors,[])
 console.log('Furniture OK')
 }catch(e){console.error(errors);if(out&&browser.contexts()[0]?.pages()[0])await browser.contexts()[0].pages()[0].screenshot({path:out+'/fail.png'});throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
