const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/chuyen-nha'
 let browser
 try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const errors=[]
  async function open(width,url=root){
   const p=await browser.newPage({viewport:{width,height:812},hasTouch:width===375,colorScheme:width===375?'dark':'light'})
   p.setDefaultTimeout(20000)
   if(width===375)await p.addInitScript(()=>{
    window.drawCalls=0
    const proto=WebGL2RenderingContext.prototype
    for(const name of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){
     const draw=proto[name]
     proto[name]=function(...args){window.drawCalls++;return draw.apply(this,args)}
    }
   })
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
   await p.goto(url)
   return p
  }
  const click=(p,name)=>p.getByRole('button',{name}).first().click()
  const a=await open(375)
  await click(a,/Bắt đầu chơi/)
  await a.locator('.mv3-grab').tap()
  await a.getByText(/Đang khiêng/).waitFor()
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const pad=await a.locator('.mv3-pad').boundingBox()
  await a.mouse.move(pad.x+pad.width/2,pad.y+6);await a.mouse.down()
  await a.getByText(/1\/3/).first().waitFor()
  await a.mouse.up()
  await click(a,/Tạm dừng/)
  await a.locator('.mv3-end').waitFor()
  await a.waitForTimeout(300)
  const pausedDraws=await a.evaluate(()=>window.drawCalls)
  assert.ok(pausedDraws>0)
  await a.waitForTimeout(500)
  assert.equal(await a.evaluate(()=>window.drawCalls),pausedDraws)
  await a.setViewportSize({width:740,height:375})
  await a.waitForFunction(n=>window.drawCalls>n,pausedDraws)
  await a.setViewportSize({width:375,height:812})
  console.log('Paused: 0 draw calls in 500 ms, redraw on resize OK')
  console.log('Solo delivery OK')
  await a.goto(root)
  await click(a,/Online/)
  await click(a,/Bắt đầu chơi/)
  await click(a,/Tạo phòng riêng/)
  await a.waitForURL(/phong=/)
  const b=await open(1200,a.url())
  await click(a,/Bắt đầu trận/)
  await b.locator('.mv3-scene').waitFor()
  let joins=0
  await b.route('**/api/moving/join',route=>++joins===1?route.abort('failed'):route.continue())
  await b.reload()
  await b.locator('.mv3-scene').waitFor()
  assert.ok(joins>=2)
  console.log('Recovered failed join')
  const moved=()=>b.waitForResponse(r=>r.url().endsWith('/api/moving/move')&&r.ok())
  await moved()
  await b.context().setOffline(true)
  await b.getByText(/Mất mạng ·/).waitFor()
  await b.waitForTimeout(500)
  const resumed=moved()
  await b.context().setOffline(false)
  await resumed
  await b.getByText(/Mất mạng ·/).waitFor({state:'hidden'})
  assert.equal(new URL(b.url()).searchParams.get('phong'),new URL(a.url()).searchParams.get('phong'))
  await a.locator('.mv3-grab').tap()
  await a.getByText(/Đang khiêng/).waitFor()
  await b.keyboard.press('e')
  await Promise.all([a,b].map(p=>p.getByText(/Cùng khiêng/).waitFor()))
  await b.keyboard.down('ArrowRight')
  await a.keyboard.down('ArrowUp')
  await Promise.all([a,b].map(p=>p.locator('.mv3-head').getByText(/1\/3/).waitFor()))
  await a.keyboard.up('ArrowUp')
  await b.keyboard.up('ArrowRight')
  assert.deepEqual(errors,[])
  console.log('Online delivery OK')
 }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
