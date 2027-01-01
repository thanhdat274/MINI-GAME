const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const out=process.env.SHOT
async function run(){
 const {server}=await import('../serve.mjs')
 const {db}=require('../backend/server')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/thi-tran-hanh-phuc'
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 const p=await browser.newPage({viewport:{width:375,height:790},hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
 p.setDefaultTimeout(8000)
 const btn=name=>p.getByRole('button',{name}).first(),tab=name=>p.getByRole('radio',{name}).first().click()
 const start=()=>btn(/Bắt đầu chơi/).click()
 const api=(path,body={})=>p.evaluate(([path,body])=>fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()),[path,body])
 const shot=async name=>{
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Cuộn ngang: '+name)
  if(out){await p.waitForTimeout(700);await p.screenshot({path:out+'/'+name+'.png'})}
 }
 const edit=(table,fn)=>{
  const row=db.prepare('SELECT owner,data FROM '+table).get(),v=JSON.parse(row.data)
  fn(table==='markets'?v.g:v);db.prepare('UPDATE '+table+' SET data=? WHERE owner=?').run(JSON.stringify(v),row.owner)
 }
 await p.goto(root);await shot('start');await start()
 await p.locator('.tw-map').waitFor();await shot('m-new')
 await btn(/Nhà dân.*40/).click();await shot('m-build')
 await btn(/^Đất ô 42$/).tap()
 await btn(/^Nhà cấp 4 ô 42$/).waitFor()
 await btn(/Dừng xây/).click()
 assert.match(await p.locator('.business-wallet').innerText(),/140/)
 // Chạm nhà để nâng cấp.
 await p.locator('.tw-building[data-p="42"]').click({force:true})
 await btn(/Nâng cấp · 60/).waitFor();await shot('m-upgrade');await btn(/Nâng cấp · 60/).click()
 await btn(/^Nhà phố ô 42$/).waitFor()

 // Mở cả chuỗi, cho xe và tàu chạy.
 for(const k of ['farm','factory','freight','bistro','market','port','tailor'])await api(k+'/sync')
 const now=Date.now()
 edit('farms',f=>{f.bag=f.bag.map((_,i)=>i<22?i%4*3+4:0);f.coins+=5200;f.trips[9]={count:0,ready:now+38000};f.plots[0]={seed:0,ready:now-5}})
 edit('tailors',f=>{f.bag[22]=3;f.bag[25]=5})
 edit('freights',f=>{f.job={source:'farm',target:'market',i:0,count:4,path:[1,2],cargo:'🥕 Cà rốt',at:now-20000,until:now+40000,duration:60000,reward:20}})
 edit('ports',f=>{f.ships.push({...f.offers[0],id:91,at:now,due:now+600000});f.away.push({id:92,cls:1,place:1,at:now-9000,until:now+90000,pay:50},{id:93,cls:2,place:2,at:now-90000,until:now-1,pay:90})})
 edit('towns',g=>{g.pop=26;g.coins-=900;g.tax=120;for(const [q,b] of [[41,'flat'],[104,'house'],[2,'park'],[22,'farm'],[45,'statue'],[64+20+1,'lamp'],[24,'fountain'],[122,'bench'],[44,'office']])if(!g.land[q])g.land[q]=b;g.lv[104]=2;g.rev++})
 await p.reload();await start();await p.locator('.tw-alert').first().waitFor()
 assert.ok(await p.locator('.tw-alert').count()>=4)
 await p.getByText(/^🥕 [0-9]+s$/).waitFor({state:'attached'})
 await p.getByText('💰 Đã về').waitFor({state:'attached'})
 // Xe chạy thật: vị trí đổi theo thời gian.
 const at=()=>p.locator('.tw-map svg text',{hasText:/^🥕 /}).evaluate(e=>e.parentNode.parentNode.getAttribute('transform'))
 const a=await at();await p.waitForTimeout(900);assert.notEqual(a,await at())
 await shot('m-live')
 await tab('Dân cư');await shot('m-people')
 // Nhiệm vụ: nhận thưởng lễ hội, mở hội, đặt quà, làm bước đầu của chuỗi và nhận hợp đồng.
 await tab(/^Nhiệm vụ/);await p.locator('.tw-goals').first().waitFor();await shot('m-event')
 const seven=[['farms','got',{0:99}],['factories','got',{18:99}],['freights','done',99],['bistros','served',99],['markets','customers',99],['ports','sent',99],['tailors','sewn',99]]
 const before=Object.fromEntries(seven.map(([t])=>[t,0]))
 for(const [t,k,v] of seven)edit(t,g=>{before[t]=g[k];g[k]=v})
 edit('towns',g=>{g.food=g.goods=200;g.coins+=900})
 await p.reload();await start();await p.locator('.tw-dot').waitFor();await tab(/^Nhiệm vụ/)
 await btn(/^\+[0-9]+$/).click();await p.getByText(/^Nhận [0-9]+ xu: /).waitFor()
 await btn('Mở hội').click();await p.getByText(/bắt đầu! Nhận/).waitFor();await shot('m-party')
 await tab('Chuỗi nhiệm vụ');await shot('m-story');await btn(/^\+[0-9]+$/).click();await p.getByText(/Bước tiếp theo/).waitFor()
 await tab('Hợp đồng');await btn('Nhận').click();await p.getByText(/Đã nhận hợp đồng/).waitFor();await shot('m-deal')
 await tab('Xây');await btn(/Quà tặng/).click();await btn(/^Đất ô 82$/).tap();await p.getByText(/Đã xây/).waitFor();await btn(/Dừng xây/).click();await shot('m-gift')
 for(const [t,k] of seven)edit(t,g=>{g[k]=before[t]})
 await tab('Nhân viên');await p.locator('.tw-crew-list').waitFor();await shot('m-crew')
 await btn(/^👩‍🌾/).click();await btn(/Thuê · 150/).click();await p.getByText(/Đã thuê nông dân/).waitFor();await btn(/Lên cấp 2 · 400/).click();await p.getByLabel('Gieo cây').selectOption('0')
 await p.getByText(/sẽ trồng cà rốt/).waitFor()
 const due=()=>db.prepare("UPDATE staffs SET due=1,data=json_set(data,'$.at',json_extract(data,'$.at')-1500000)").run()
 due();await api('farm/sync')
 const team=await api('staff/sync');assert.ok(team.c.log.farm.did['Thu hoạch']>0);assert.ok(team.c.log.farm.did['Gieo hạt']>0)
 await p.reload();await start();await tab('Nhân viên');await btn(/^👩‍🌾/).click();await p.getByText(/Hôm nay · [0-9]+ việc/).waitFor();await shot('m-worker')
 await btn('Cho nghỉ').click();await btn('Vào ca').waitFor()
 await btn(/Danh sách/).click()
 await tab('Kho');await shot('m-stock')
 await btn(/^Cà rốt, /).click();await shot('m-item')
 await btn('Thêm 1').click();await btn(/Giao siêu thị/).click()
 await p.locator('.tw-note').waitFor();await shot('m-moved')
 assert.equal((await api('town/sync')).chain.stock.find(v=>v.id===0).at.market,2)
 await btn(/Danh sách/).click();await btn('Trang sau').click();await tab(/Cần xử lý/);await shot('m-todo')
 await tab('Tài chính');await p.locator('.tw-chart svg').waitFor();await shot('m-money')
 await btn('Xem bảng').click();await p.locator('.tw-table td').first().waitFor();await btn('Xem biểu đồ').click()
 await tab('Tài sản');await shot('m-assets')
 await tab('Xếp hạng');await p.getByLabel('Tên mục tiêu').fill('Mua tàu lớn');await p.getByLabel('Số xu cần có').fill('9000')
 await p.getByRole('button',{name:'Đặt',exact:true}).click();await p.getByText('🎯 Mua tàu lớn').waitFor();assert.notEqual((await api('town/sync')).g.name,'Mua tàu lớn');await shot('m-rank')
 await tab('Dân cư');await btn(/Bạn bè và mã/).click()
 const code=(await p.locator('.tw-panel b').first().innerText()).match(/[0-9]{6}/)[0]

 await p.setViewportSize({width:1250,height:820})
 await tab('Xây');await shot('d-map')
 // Mở hết đất để xem bản đồ lớn nhất.
 const keep=JSON.parse(db.prepare('SELECT data FROM towns').get().data)
 edit('towns',g=>{g.n=15;g.pop=80;g.tick=4;for(let k=7;k<15;k++){g.land[20*3+k]='road';g.land[20*k+3]='road'};for(let y=4;y<11;y++)g.land[20*y+8]??='road';for(let y=4;y<11;y++){g.land[20*y+7]??='flat';g.land[20*y+9]??='house';g.lv[20*y+7]=y%3;g.lv[20*y+9]=y%3}g.rev++})
 await p.reload();await start();await btn(/ô 294$/).waitFor({state:'attached'});await shot('d-big')
 edit('towns',g=>{for(const k of Object.keys(g))delete g[k];Object.assign(g,keep,{rev:keep.rev+9})})
 await p.goto(root+'?tab=kho');await start();await btn(/^Cà rốt, /).waitFor();await shot('d-stock')
 await btn(/^Cà rốt, /).click();await shot('d-item')
 await p.goto(root+'?tab=nhiem-vu');await start();await p.locator('.tw-deals').waitFor();await shot('d-quest');await p.emulateMedia({colorScheme:'dark'});await shot('d-dark-quest');await p.emulateMedia({colorScheme:'light'})
 await p.goto(root+'?tab=nhan-vien');await start();await p.locator('.tw-crew-one').waitFor();await shot('d-crew');await p.emulateMedia({colorScheme:'dark'});await shot('d-dark-crew');await p.emulateMedia({colorScheme:'light'})
 await tab('Tài chính');await p.locator('.tw-chart g[tabindex]').last().hover();await p.locator('.tw-tip').waitFor();await shot('d-money')
 await p.emulateMedia({colorScheme:'dark'});await shot('d-dark-money');await tab('Kho');await shot('d-dark-stock')
 await p.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});await p.reload();await start();await p.locator('.tw-map').waitFor()

 const guest=await browser.newPage()
 await guest.goto(root+'?pho='+code)
 await guest.locator('.tw-map').waitFor()
 assert.equal(await guest.locator('.business-wallet,.tw-grid,.tw-alert').count(),0)
 await p.locator('.tw-building[data-p="22"]').click()
 await p.waitForURL('**/nong-trai-vui-ve*')
 await start()
 await p.locator('.business-wallet').waitFor()
 assert.deepEqual(errors,[])
 console.log('Town OK')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
