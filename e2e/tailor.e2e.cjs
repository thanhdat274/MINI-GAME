const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const out=process.env.SHOT
// Đồng hồ máy chủ tua nhanh được để khỏi chờ máy may.
const real=Date.now
let skip=0
Date.now=()=>real()+skip
async function run(){
 const {pattern,advise,undone}=await import('../frontend/src/games/tailor/rules.mjs')
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 const p=await browser.newPage({viewport:{width:375,height:790},hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
 p.setDefaultTimeout(6000)
 const btn=name=>p.getByRole('button',{name}).first(),may=()=>p.getByRole('button',{name:'May',exact:true}).first(),tab=name=>p.getByRole('radio',{name,exact:true}).click()
 const shot=async name=>{
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Cuộn ngang: '+name)
  if(out){await p.waitForTimeout(600);await p.screenshot({path:out+'/'+name+'.png'})}
 }
 const api=(path,body={})=>p.evaluate(([path,body])=>fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json()),[path,body])
 const sync=()=>api('tailor/sync')
 const dot=q=>p.locator('[data-q="'+q+'"]')
 const center=async q=>{const b=await dot(q).locator('circle').first().boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
 // May theo gợi ý của luật; `drag` thì kéo một mạch thay vì chạm.
 async function sew(drag,name){
  const {edges}=pattern((await sync()).g.job),list=[]
  while(undone(edges,list).size){
   const {from,to}=advise(edges,list)
   if(list.at(-1)?.at(-1)!==from)list.push([from])
   list.at(-1).push(to)
  }
  for(const [k,s] of list.entries()){
   if(k&&await btn('✂️ Cắt chỉ').isEnabled())await btn('✂️ Cắt chỉ').click()
   if(drag){
    await p.mouse.move(...await center(s[0]));await p.mouse.down()
    for(const [n,q] of s.slice(1).entries()){
     // Chấm cuối biến mất khi may xong, nên đo trước khi kéo.
     const [x,y]=await center(q),[a,b]=await center(s[n])
     await p.mouse.move((a+x)/2,(b+y)/2);await p.mouse.move(x,y)
    }
    await p.mouse.up()
   }else for(const [n,q] of s.entries()){await dot(q).click({force:true});if(!k&&n===3&&name)await shot(name)}
  }
  await btn('Hoàn thành · 3 sao').waitFor()
 }
 await p.goto(root+'/xuong-may-hanh-phuc')
 await shot('start')
 await btn(/Bắt đầu chơi/).click()
 await may().waitFor()
 await shot('m-home')
 await may().click()
 await btn(/Cắt vải và may/).waitFor();await shot('m-prep')
 await btn(/Cắt vải và may/).click()
 await p.locator('.sw-board').waitFor();await shot('m-sew')
 await btn(/Gợi ý 1/).click();await p.locator('.sw-hint').waitFor({state:'attached'})
 await sew(false,'m-sew2');await shot('m-done')
 await p.reload();await btn(/Bắt đầu chơi/).click()
 await btn('Hoàn thành · 3 sao').click() // Đường may dở còn nguyên sau khi tải lại.
 await p.getByText(/3 sao · .* trả .* xu/).waitFor()
 const first=(await sync()).g
 assert.ok(first.coins>0)
 await p.setViewportSize({width:1250,height:820});await shot('d-home')
 await btn('👕 May để bán').click();await p.getByLabel('Mẫu đồ').first().click();await p.getByRole('option',{name:/Áo thun/}).click();await shot('d-prep');await btn(/Cắt vải và may/).click()
 await p.locator('.sw-board').waitFor();await sew(true);await shot('d-sew');await btn(/Hoàn thành/).click()
 await p.getByText(/cất 2 áo thun vào tủ/).waitFor()
 await tab('Kho vải');await p.getByLabel('Số phần mua').fill('2');await btn('Mua · 12 xu').click();await p.getByText('Đã mua 2 phần vải thường.').waitFor();await shot('d-stock')
 await tab('Máy may');await btn('Chạy máy').click();await p.getByText('Máy đã chạy.').waitFor();await shot('d-machine')
 await tab('Chuỗi');await btn(/Bán tại tiệm/).click();await p.getByText(/Đã bán 1 áo thun/).waitFor()
 await btn(/Gửi miễn phí tới siêu thị/).click();await p.getByText(/Đã gửi 1 áo thun tới siêu thị/).waitFor();await shot('d-chain')
 await tab('Nâng cấp');await btn('90 xu').click();await p.getByText('Đã nâng cấp mô-tơ êm.').waitFor();await shot('d-up')
 skip=600000
 await p.reload();await btn(/Bắt đầu chơi/).click()
 await btn('Lấy 3 áo thun').click();await p.getByText(/Đã cất 3 áo thun/).waitFor()
 // Đồng phục cho nhà máy rồi kiểm tra trò kia nhận được.
 await api('factory/sync');await tab('Chuỗi')
 await btn('Tặng').waitFor();await p.locator('.sw-item',{hasText:'Nhà máy'}).getByRole('button').click()
 await p.getByText(/Nhà máy đã mặc áo thun mới/).waitFor()
 assert.equal((await api('factory/sync')).g.uniform,10)
 // Nhanh tay, may thêm một món khác màu cho đủ ba bộ.
 await btn(/Đổi chế độ/).click();await p.locator('dialog[open] .primary').click()
 await btn('⚡ Nhanh tay').click();await btn(/Bắt đầu chơi/).click();await tab('Tiệm may')
 for(let k=0;k<7&&Object.keys((await sync()).g.looks).length<3;k++){
  const {g}=await sync(),o=g.orders.find((v,n)=>n<2&&!(g.looks[v.i*8+v.color]))||g.orders[0]
  await api('tailor/cut',{rev:g.rev,order:o.seed,color:o.color&&!o.own&&!g.dye[o.color]?0:o.color,trim:o.trim,fast:true})
  await p.reload();await btn(/Bắt đầu chơi/).click()
  await p.locator('.sw-time').waitFor();await sew(false);await btn(/Hoàn thành/).click();await may().waitFor()
 }
 await tab('Sàn diễn');await shot('d-show-empty')
 for(let k=0;k<3;k++)await p.locator('.sw-looks button').nth(k).click()
 await shot('d-show');await btn(/Mở màn/).click();await p.getByText(/Khán giả/).waitFor()
 await p.setViewportSize({width:375,height:667})
 await shot('m-show');await tab('Kho vải');await shot('m-stock');await tab('Chuỗi');await shot('m-chain')
 await p.evaluate(()=>document.documentElement.dataset.theme='dark')
 await tab('Máy may');await shot('m-machine-dark');await tab('Tiệm may');await shot('m-home-dark')
 await may().click();await shot('m-prep-dark');await p.setViewportSize({width:1250,height:820});await shot('d-prep-dark')
 for(const [path,name] of [['van-chuyen-hang-hoa?don=tailor','x-freight'],['quan-ly-cang-bien?tab=kho','x-port'],['quan-ly-nha-may-che-bien','x-factory'],['thi-tran-hanh-phuc','x-town']]){
  await p.goto(root+'/'+path);await btn(/Bắt đầu chơi/).click();await p.waitForTimeout(700);await shot(name)
 }
 assert.deepEqual(errors,[])
 console.log('Tailor OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
