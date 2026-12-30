const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('./serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port+'/chem-hoa-qua'
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const touch of [false,true]){
  const p=await browser.newPage({viewport:touch?{width:360,height:740}:{width:1280,height:840},hasTouch:touch})
  p.setDefaultTimeout(6500)
  p.on('pageerror',e=>console.error(e.message))
  await p.goto(url)
  const click=s=>p.locator('.fruitGame button').filter({hasText:s}).first().click()
  await click('Cổ điển')
  const field=p.locator('.fruitField canvas')
  await field.scrollIntoViewIfNeeded()
  const {x,y,width,height}=await field.boundingBox()
  const client=await p.context().newCDPSession(p)
  const dispatch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  await p.waitForTimeout(600)
  for(let i=1;i<9;i++){
    const yy=y+height*i/10
    if(touch){
      await dispatch('touchStart',x+4,yy)
      await dispatch('touchMove',x+width-4,yy)
      await dispatch('touchEnd')
    }else{
      await p.mouse.move(x+4,yy);await p.mouse.down();await p.mouse.move(x+width-4,yy);await p.mouse.up()
    }
  }
  await p.locator('.fruitTop b').first().filter({hasText:/[1-9]/}).waitFor()
  await p.getByLabel('Tạm dừng',{exact:true}).click()
  await click('Tiếp tục')
  await p.getByText('Hết mạng!').waitFor({timeout:12000})
  await click('Chơi lại')
  await p.getByLabel('Tạm dừng',{exact:true}).click()
  await click('Chọn chế độ')
  await p.reload()
  assert.match(await p.locator('.fruitMode strong').first().innerText(),/[1-9]/)
  await click('Thư giãn')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  console.log(touch?'touch OK':'mouse OK')
 }
 }finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
