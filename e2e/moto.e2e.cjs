const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {join}=require('node:path')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const shots=process.env.MOTO_SHOTS // Đặt thư mục nếu muốn lưu ảnh.
const path='/dua-xe-dia-hinh'
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+path
 const browser=await chromium.launch({channel:'chrome'}),errors=[]
 const shot=(p,name)=>shots?p.screenshot({path:join(shots,name+'.png')}):null
 const open=async(i,scheme)=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i,colorScheme:scheme})
  p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root);return p
 }
 const click=(p,name)=>p.getByRole('button',{name}).first().click()
 const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
 const quit=async p=>{await click(p,/Đổi chế độ/);const ask=p.locator('.cv-ask .primary');if(await ask.isVisible().catch(()=>false))await ask.click();await p.getByRole('button',{name:/Bắt đầu chơi/}).waitFor()}
 try{
  const [a,b]=await Promise.all([open(0,'light'),open(1,'dark')])
  await a.getByRole('button',{name:/Bắt đầu chơi/}).waitFor()
  assert.equal(await a.locator('canvas').count(),0,'Không được vào thẳng ván')
  assert.ok(await wide(a)<=0,'Màn hình bắt đầu cuộn ngang')
  await shot(a,'menu-phone');await shot(b,'menu-dark')
  // Từng chế độ chơi một mình đều vào được ván và quay ra được.
  const modes=[/Phiêu lưu/,/Đấu máy/,/Sinh tồn/,/Đấu đội/,/Săn xu/,/Biểu diễn/,/Tự do/]
  await Promise.all([0,1,2].map(async k=>{
   const p=await open(1,k?'light':'dark')
   for(const [i,name] of modes.entries())if(i%3===k){
    await p.locator('.entry-choices').first().getByRole('button',{name}).click()
    await click(p,/Bắt đầu chơi/)
    await p.locator('.moto-hud').waitFor()
    assert.equal(await p.locator('.entry-choices').count(),0,'Trong ván không được có chỗ chọn')
    await p.keyboard.down('ArrowUp');await p.waitForTimeout(6500)
    await shot(p,'mode-'+i)
    await p.keyboard.up('ArrowUp')
    assert.match(await p.locator('.moto-hud').innerText(),/🪙/)
    await quit(p)
   }
   await p.close()
  }))
  // Điện thoại: giữ nút Ga thì xe chạy.
  await a.locator('.entry-choices').first().getByRole('button',{name:/Tự do/}).click()
  await click(a,/Bắt đầu chơi/)
  await a.locator('.moto-hud').waitFor()
  const gas=await a.getByRole('button',{name:'Ga',exact:true}).boundingBox()
  assert.ok(gas.height>=44&&gas.y+gas.height<=740,'Nút Ga phải nằm trong màn hình')
  await a.mouse.move(gas.x+20,gas.y+20);await a.mouse.down();await a.waitForTimeout(7000);await a.mouse.up()
  assert.ok(await wide(a)<=0,'Trong ván cuộn ngang')
  const far=Number((await a.locator('.moto-hud').innerText()).match(/(\d+) m/)[1])
  assert.ok(far>15,'Xe không chạy: '+far)
  await shot(a,'free-phone')
  await click(a,/Kết thúc/);await a.locator('.moto-end').waitFor();await shot(a,'end-phone')
  await quit(a);console.log('Chơi một mình OK',far,'m')
  // Online: tạo phòng, mời bằng link, đua, tải lại trang.
  await a.locator('.entry-choices').first().getByRole('button',{name:/Săn xu/}).click()
  await click(a,/Online/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
  await a.waitForURL(/phong=\d{6}/)
  const code=a.url().match(/phong=(\d{6})/)[1]
  await b.goto(root+'?phong='+code)
  await b.locator('.room-seats li:not(.room-free)').nth(1).waitFor();await a.locator('.room-seats li:not(.room-free)').nth(1).waitFor()
  await shot(a,'lobby-phone');assert.ok(await wide(a)<=0,'Phòng chờ cuộn ngang')
  let syncs=0,bad=[];b.on('response',r=>{if(r.url().includes('/api/moto/')){syncs++;if(!r.ok())bad.push(r.status())}})
  await click(a,/Xuất phát/)
  await Promise.all([a,b].map(p=>p.locator('.moto-hud').waitFor()))
  await b.keyboard.down('ArrowUp');await b.waitForTimeout(9000)
  await shot(b,'online');await shot(a,'online-phone')
  await b.reload();await b.locator('.moto-hud').waitFor()
  await b.keyboard.down('ArrowUp');await b.waitForTimeout(4000)
  const state=await b.evaluate(async code=>(await fetch('/api/moto/sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code})})).json(),code)
  assert.equal(state.names.length,4);assert.ok(state.riders[state.me].x>15,'Máy chủ không thấy xe chạy: '+state.riders[state.me].x)
  assert.ok(syncs>10);assert.deepEqual(bad,[])
  await Promise.all([a,b].map(p=>p.locator('.moto-end').waitFor({timeout:75000})))
  await shot(b,'online-end');await click(a,/Chơi lại/)
  await b.locator('.moto-end').waitFor({state:'detached'})
  await quit(b);assert.ok(!b.url().includes('phong='))
  await click(b,/Cách chơi/);await b.getByText('Giữ Ga để chạy',{exact:false}).first().waitFor()
  assert.deepEqual(errors,[]);console.log('Online OK')
 }catch(e){console.error(errors);await browser.contexts().at(-1)?.pages()[0]?.screenshot({path:join(require('os').tmpdir(),'moto-fail.png')}).catch(()=>{});throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
