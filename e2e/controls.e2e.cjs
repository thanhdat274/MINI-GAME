const {chromium}=require('playwright')
const assert=require('node:assert/strict')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
delete process.env.ALERT_WEBHOOK
;(async()=>{
  const {server}=await import('../serve.mjs')
  await new Promise(done=>server.listen(0,'127.0.0.1',done))
  const base='http://127.0.0.1:'+server.address().port
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})
    const errors=[]
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    p.setDefaultTimeout(12000)
    const client=await p.context().newCDPSession(p)
    const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
    const play=async path=>{
      await p.goto(base+'/'+path)
      await p.locator('main button.primary').first().tap()
    }
    await play('2048')
    const board=p.locator('.star-board')
    await board.scrollIntoViewIfNeeded()
    const box=await board.boundingBox()
    const center={id:1,x:box.x+box.width/2,y:box.y+box.height/2}
    const sign=await board.evaluate(el=>Array.from(el.children).some((c,i)=>c.textContent&&i%4>0)?-1:1)
    const count=()=>p.locator('.star-stats b').last().innerText()
    await touch('Start',center)
    await touch('Move',{...center,x:center.x+60*sign})
    await p.waitForFunction(()=>document.querySelector('.star-stats div:last-child b').innerText==='1')
    await touch('Move',{...center,x:center.x-80*sign})
    await touch('End')
    assert.equal(await count(),'1')
    await p.keyboard.press(sign<0?'ArrowRight':'ArrowLeft')
    assert.equal(await count(),'2')
    await play('ran-san-moi')
    const arena=p.locator('.snake-arena-shell')
    await arena.scrollIntoViewIfNeeded()
    const rect=await arena.boundingBox()
    const point={id:2,x:rect.x+rect.width*.35,y:rect.y+rect.height*.5}
    await touch('Start',point)
    await touch('Move',{...point,x:point.x+72})
    const knob=p.locator('.snake-joystick-knob')
    await knob.waitFor()
    assert.match(await knob.getAttribute('style'),/translate3d/)
    await touch('Cancel')
    await knob.waitFor({state:'hidden'})
    await p.evaluate(()=>localStorage.setItem('bombView','2d'))
    await play('dat-bom')
    await p.getByRole('button',{name:'2D',exact:true,pressed:true}).waitFor()
    const pad=p.locator('.bomb-pad')
    await pad.scrollIntoViewIfNeeded()
    const r=await pad.boundingBox()
    const mid={id:3,x:r.x+r.width/2,y:r.y+r.height/2}
    await touch('Start',{...mid,x:mid.x+36})
    await touch('Move',mid)
    await touch('End')
    await p.keyboard.down('ArrowRight')
    await p.keyboard.up('ArrowRight')
    await play('ban-ga')
    const ship=p.locator('canvas[aria-label="Bàn chơi Bắn gà vũ trụ"]')
    await ship.scrollIntoViewIfNeeded()
    const s=await ship.boundingBox()
    const finger={id:4,x:s.x+s.width/2,y:s.y+s.height*.6}
    await touch('Start',finger)
    await touch('Move',{...finger,x:finger.x-50})
    await touch('Cancel')
    await p.keyboard.down('Space')
    await p.keyboard.press('ArrowLeft')
    await p.keyboard.up('Space')
    assert.deepEqual(errors,[])
    console.log('2048 one swipe, keyboard, snake joystick cancel and bomb controls passed')
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
