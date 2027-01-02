const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const out=process.env.SHOT
// Đồng hồ máy chủ tua nhanh được để khỏi chờ máy bay.
const real=Date.now
let skip=0
Date.now=()=>real()+skip
async function run(){
 const {plan,draftOf}=await import('../frontend/src/games/airport/rules.mjs')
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
 const sync=()=>api('airport/sync'),enter=()=>btn(/Bắt đầu chơi/).click(),again=async()=>{await p.reload();await enter();await p.locator('.ap-top').waitFor()}
 const edit=(table,change)=>{const row=db.prepare('SELECT owner,data FROM '+table).get(),g=JSON.parse(row.data);change(table==='markets'?g.g:g);db.prepare('UPDATE '+table+' SET data=?,version=version+1 WHERE owner=?').run(JSON.stringify(g),row.owner)}
 const later=async m=>{skip+=m*60000;await again()}
 const box=async()=>plan(draftOf((await sync()).g))
 const spot=(s,who='')=>btn(new RegExp('^Ghế hàng '+((s>>2)+1)+(s%4%3?' lối đi':' cửa sổ')+(s%4<2?' phía trên':' phía dưới')+', '+who))
 const guest=i=>p.locator('.ap-tray button').nth(i)
 // Xếp lần lượt theo lời giải; khách chờ luôn đứng theo thứ tự nên khách đầu khay là khách kế tiếp.
 const fill=async q=>{await btn('🔄 Gỡ hết').isEnabled()&&await btn('🔄 Gỡ hết').click();for(let i=0;i<q.count;i++){if(await guest(0).getAttribute('aria-pressed')!=='true')await guest(0).click();await spot(q.sol[i]).click()}}
 // Đổi cỡ màn hình xong trang còn co lại một nhịp nên đợi tối đa 3 giây.
 const fits=name=>p.waitForFunction(()=>document.querySelector('.ap-plan>.ap-desk').getBoundingClientRect().bottom<=innerHeight+1,null,{timeout:3000}).catch(()=>assert.fail('Khoang ghế tràn màn hình: '+name))
 await p.goto(root+'/quan-ly-san-bay');await shot('m-start');await enter()
 await btn('Cổng trống 1').waitFor();await shot('m-home')
 await tab('Phòng vé');await shot('m-jobs');await btn('Nhận máy bay nhỏ').click();await text('Khách đi chơi đã tới cổng. Xếp chỗ thôi!')
 await tab('Sân bay');await shot('m-seat');await btn(/Khách đi chơi · máy bay nhỏ, chờ bạn/).dispatchEvent('click')
 await p.locator('.ap-cabin').waitFor();await shot('m-cabin');await fits('m-cabin')
 const q=await box(),touch=await spot(0).evaluate(e=>e.getBoundingClientRect().height);assert.ok(touch>=44,'Ghế cao '+touch)
 assert.ok(await btn('Còn 6 khách chưa có chỗ').isDisabled())
 // Gợi ý, xếp, mời đứng dậy, lùi, bàn phím, để sau rồi mở lại vẫn còn chỗ.
 await btn(/Gợi ý, còn 1/).click();await p.locator('.ap-hint').waitFor();await shot('m-hint');assert.ok(await btn(/Gợi ý, còn 0/).isDisabled())
 const s0=q.sol[0],on=()=>spot(s0,'(?!trống)').waitFor(),off=()=>spot(s0,'trống').waitFor()
 await spot(s0).click();await on();await guest(0).click();await spot(s0).click();await spot(s0).click();await off();await btn('↩ Lùi').click();await on()
 await guest(0).click();await spot(s0).focus();await p.keyboard.press('Enter');await p.keyboard.press(' ');await off();await btn('↩ Lùi').click();await on()
 await btn('Để sau').click();await btn('💺 Xếp chỗ').click();await on()
 await fill(q);await btn(/⭐⭐⭐ Cất cánh/).waitFor();await shot('m-won')
 // Đổi chỗ hai khách đang ngồi rồi đổi lại.
 await spot(q.sol[0]).click();await spot(q.sol[1]).click();await spot(q.sol[0]).click();await spot(q.sol[1]).click()
 await btn(/⭐⭐⭐ Cất cánh/).click();await text(/3 sao · máy bay đã cất cánh/);await shot('m-fly')
 await later(4.2);await shot('m-done');await btn(/^Nhận \d+ xu/).click();await text(/Khách đi chơi đã hạ cánh an toàn/)
 const r=await sync();assert.ok(r.g.coins>0);assert.equal(r.g.flown,1)
 // Mở mười hai trò kia, sân bay cấp cao, chuyến bay ở đủ giai đoạn.
 for(const k of ['farm','factory','freight','bistro','market','port','tailor','recycle','energy','build','garage','town'])await api(k+'/sync')
 edit('farms',g=>{g.xp=90});edit('markets',g=>{g.customers=12});edit('recycles',g=>{g.bag[31]=3;g.bag[32]=1;g.loads=5});edit('garages',g=>{g.fixed=5})
 const now=Date.now(),c=(id,source,size,step,ms,more)=>({id,source,size,used:[2,2,1,1,1],step,at:now-60000,until:now+ms,draft:{seed:id*99,size},...more})
 edit('airports',g=>{g.xp=520;g.coins+=3500;g.up.store=3;g.up.gate=2;g.bag=[190,190,90,90,90];g.lanes={0:{step:3,paint:5,decal:1},1:{step:2,paint:2,decal:0,until:now-1},2:{step:1,paint:4,decal:0},3:{step:3,paint:0,decal:2},4:{step:2,paint:5,decal:0,until:now+300000}}
  g.planes=[c(91,'freight',2,'seat',0),c(92,'town',1,'fly',300000,{stars:2}),c(93,'tailor',2,'fly',-1,{stars:3,who:1}),c(94,'port',0,'fly',90000,{stars:3})]})
 await p.setViewportSize({width:1250,height:820});await again();await btn(/Cư dân du lịch · máy bay vừa, đang bay/).waitFor();await shot('d-home')
 await btn(/Người mẫu · máy bay lớn, đã hạ cánh/).dispatchEvent('click');await text(/Người mẫu đã hạ cánh/)
 await btn(/Đội tài xế · máy bay lớn, chờ/).dispatchEvent('click');await p.locator('.ap-cabin').waitFor();await shot('d-cabin')
 await fill(await box());await btn(/⭐⭐⭐ Cất cánh/).waitFor();await shot('d-won');await fits('d-won');await btn(/Cất cánh/).click();await text(/máy bay đã cất cánh/)
 await tab('Phòng vé');await btn(/Siêu thị 2 đoàn/).click();await shot('d-jobs');await btn('Nhận máy bay vừa').click();await text(/Khách trúng thưởng đã tới cổng/)
 edit('airports',g=>{g.planes.pop()});await again();await tab('Phòng vé');await btn('Nhận bao').click();await text(/Đã nhận bao máy bay!/)
 await tab('Đồ dùng');await shot('d-shop');await btn('Mua 5 suất ăn').click();await text('Đã mua 5 suất ăn.')
 await p.locator('.ap-line',{hasText:'1 món đổi 3 suất ăn'}).getByRole('button').click();await text('Đã nhận 3 phần đồ dùng từ Nhà máy tái chế.')
 await tab('Chuỗi')
 for(const [name,key] of [['Nông trại','farm'],['Nhà máy','factory'],['Vận chuyển','freight'],['Nhà hàng','bistro'],['Siêu thị','market'],['Cảng biển','port'],['Xưởng may','tailor'],['Tái chế','recycle'],['Năng lượng','energy'],['Xây dựng','build'],['Gara','garage'],['Thị trấn','town']]){await btn('Đưa khách tới '+name).click();await text('Đoàn khách đang ghé '+name);assert.ok((await sync()).tour[key]>0,key)}
 await shot('d-chain')
 // Đường bay: mở, xếp chỗ, cất cánh, sơn máy bay.
 await tab('Đường bay');await shot('d-lanes');await btn('Sơn máy bay đi Hội An').click();await btn('Tím mộng').click();await btn('Cầu vồng').click();await shot('d-paint');await btn('🎨 Sơn và lấy bưu thiếp').click();await text(/Có bưu thiếp Hội An/)
 await btn('Cất cánh đi Phú Quốc').click();await text('Chuyến khai trương đi Phú Quốc đã cất cánh.')
 await btn('Mở đường bay Ai Cập').click();await text('Đã mở đường bay đi Ai Cập.');await btn('Xếp chỗ đi Ai Cập').click();await fill(await box());await btn('⭐⭐⭐ Chốt chỗ ngồi').click();await text(/chuyến khai trương chờ cất cánh/);await btn('Cất cánh đi Ai Cập').waitFor()
 await tab('Nâng cấp');await p.locator('.ap-line',{hasText:'Đường băng'}).getByRole('button').click();await text('Đã nâng cấp đường băng.');await shot('d-up')
 // Nhanh tay, giao diện tối, máy bay lớn nhất trên điện thoại nhỏ.
 edit('airports',g=>{g.planes=[{id:95,source:'port',size:2,used:[2,2,1,1,1],step:'seat',at:0,draft:{seed:77,size:2}}]})
 await again();await btn(/Đổi chế độ/).click();await p.locator('dialog[open] .primary').click();await btn('⚡ Nhanh tay').click();await enter();await btn('💺 Xếp chỗ').click()
 await p.locator('.ap-time').waitFor();await p.evaluate(()=>document.documentElement.dataset.theme='dark');await shot('d-fast-dark')
 await p.setViewportSize({width:375,height:667});await shot('m-fast-dark');await fits('m-fast-dark')
 await p.waitForTimeout(300)
 const wide=await spot(0).evaluate(e=>e.getBoundingClientRect());assert.ok(wide.height>=41&&wide.width>=44,'Ghế máy bay lớn '+wide.width+'×'+wide.height)
 await fill(await box());await btn(/⭐⭐⭐ Cất cánh/).waitFor();await shot('m-big-won')
 await btn('Để sau').click();await btn('💺 Xếp chỗ').waitFor()
 for(const [name,file] of [['Sân bay','m-home-dark'],['Phòng vé','m-jobs-dark'],['Đồ dùng','m-shop'],['Chuỗi','m-chain'],['Đường bay','m-lanes'],['Nâng cấp','m-up']]){await tab(name);await shot(file)}
 await p.evaluate(()=>document.documentElement.dataset.theme='light')
 await btn('Cách chơi').click();await p.getByText(/Xếp khách có hai điều ước trước/).waitFor({state:'attached'});await shot('m-guide')
 // Mỗi trò hiện số lượt khách đang ghé.
 for(const [path,name] of [['nong-trai-vui-ve','farm'],['quan-ly-nha-may-che-bien','factory'],['van-chuyen-hang-hoa','freight'],['nha-hang-hanh-phuc','bistro'],['quan-ly-sieu-thi','market'],['quan-ly-cang-bien','port'],['xuong-may-hanh-phuc','tailor'],['nha-may-tai-che','recycle'],['de-che-nang-luong','energy'],['cong-ty-xay-dung','build'],['gara-o-to','garage'],['thi-tran-hanh-phuc','town']]){
  await p.goto(root+'/'+path);const go=btn(/Bắt đầu chơi/);if(await go.waitFor({timeout:2500}).then(()=>1,()=>0))await go.click();await p.waitForTimeout(600);await shot('x-'+name);if(process.env.NOTE)console.log(name,await p.getByText('✈️').count())
 }
 await p.setViewportSize({width:1250,height:820});await p.goto(root+'/?nhom=mo-phong');const card=p.getByText('Quản lý sân bay').first();await card.scrollIntoViewIfNeeded();await shot('x-home')
 assert.deepEqual(errors,[])
 console.log('Airport OK')
 }catch(e){console.error(errors);if(out&&browser.contexts()[0]?.pages()[0])await browser.contexts()[0].pages()[0].screenshot({path:out+'/fail.png'});throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
