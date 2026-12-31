// Ném bóng bằng cách vung chuột và vuốt ngón tay. Chạy sau khi build: node bowling.e2e.cjs
const assert=require('node:assert/strict')
const {join}=require('node:path')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const shots=process.env.SHOTS||require('node:os').tmpdir()
async function play(browser,root,{name,touch,...view},errors){
 const p=await browser.newPage({...view,hasTouch:touch})
 p.setDefaultTimeout(15000)
 p.on('pageerror',e=>errors.push(name+': '+e.message))
 await p.goto(root)
 await p.getByRole('button',{name:/Một mình/}).click()
 await p.getByRole('button',{name:/Bắt đầu chơi/}).click()
 await p.locator('.bw-ready canvas').waitFor()
 await p.locator('.bw-view').scrollIntoViewIfNeeded()
 await p.waitForTimeout(800)
 const cdp=await p.context().newCDPSession(p)
 const send=(type,x,y)=>touch?cdp.send('Input.dispatchTouchEvent',{type:{down:'touchStart',move:'touchMove',up:'touchEnd'}[type],touchPoints:type==='up'?[]:[{x,y}]})
  :type==='down'?p.mouse.move(x,y).then(()=>p.mouse.down()):type==='up'?p.mouse.up():p.mouse.move(x,y)
 const foot=()=>p.locator('.bw-foot p').innerText()
 // Kéo lùi, chờ, rồi vung lên trong ms mili giây. side: lệch ngang so với quãng vung.
 async function swing({ms=170,side=0,bend=0,shot}){
  await p.locator('.bw-ready').waitFor()
  await p.waitForTimeout(700)
  const b=await p.locator('.bw-view').boundingBox(),x=b.x+b.width*.52,y=b.y+b.height*.78,low=y+b.height*.14,rise=b.height*.45
  await send('down',x,y)
  for(let i=1;i<=6;i++){await send('move',x,y+(low-y)*i/6);await p.waitForTimeout(16)}
  await p.waitForTimeout(300)
  if(shot)await p.screenshot({path:join(shots,`bowling-${name}-lui.png`)})
  const t0=Date.now()
  for(let k=0;k<1;){k=Math.min(1,(Date.now()-t0+8)/ms);await send('move',x+(side*k+bend*k*k)*rise,low-rise*k);await p.waitForTimeout(6)}
  await send('up',x,low-rise)
  const flying=await p.locator('.bw-ready').count()===0
  await p.waitForTimeout(250)
  const text=await foot()
  if(shot)await p.screenshot({path:join(shots,`bowling-${name}-nem.png`)})
  return{flying,text}
 }
 await p.screenshot({path:join(shots,`bowling-${name}-san.png`)})
 const slow=await swing({ms:2500})
 assert.equal(slow.flying,false,name+': kéo chậm mà vẫn ném')
 assert.match(slow.text,/nhanh hơn/)
 for(const how of [{shot:true},{side:.35},{side:-.35},{bend:.5}]){
  const r=await swing(how)
  assert.ok(r.flying,name+': vung mà không ném')
  assert.match(r.text,/km\/h/)
  console.log(name,JSON.stringify(how),r.text)
  await p.locator('.bw-ready').waitFor()
  console.log('  ',await p.locator('.bw-news').innerText())
 }
 await p.locator('.bw-more summary').click()
 await p.locator('.bw-throw').waitFor()
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+': cuộn ngang')
 await p.screenshot({path:join(shots,`bowling-${name}-thanh.png`),fullPage:true})
 await p.waitForTimeout(600)
 await p.locator('.bw-throw').scrollIntoViewIfNeeded()
 const b=await p.locator('.bw-throw').boundingBox()
 await p.mouse.move(b.x+20,b.y+20);await p.mouse.down();await p.waitForTimeout(700);await p.mouse.up()
 await p.waitForTimeout(150)
 assert.equal(await p.locator('.bw-ready').count(),0,name+': nút giữ không ném')
}
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/bowling'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
  await Promise.all([
   play(browser,root,{name:'may-tinh',viewport:{width:1200,height:900},colorScheme:'dark'},errors),
   play(browser,root,{name:'dien-thoai',touch:true,viewport:{width:375,height:740},colorScheme:'light'},errors)
  ])
  assert.deepEqual(errors,[])
  console.log('Đạt')
 }finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
