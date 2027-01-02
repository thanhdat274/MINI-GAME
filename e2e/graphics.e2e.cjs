const {chromium}=require('playwright')
const assert=require('node:assert/strict')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
delete process.env.ALERT_WEBHOOK
;(async()=>{
  const {server}=await import('../serve.mjs')
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base='http://127.0.0.1:'+server.address().port
  const browser=await chromium.launch({...require('./browser-options.cjs'),args:['--enable-unsafe-swiftshader']})
  try{
    for(const [path,selector] of Object.entries({'co-vua-3d':'main button.primary','ca-ngua-3d':'main button.primary','dat-bom':'main button.primary','ban-cung':'main button.primary'})){
      const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      await p.addInitScript(()=>localStorage.setItem('cv-quality','light'))
      p.setDefaultTimeout(20000)
      console.log(path)
      await p.goto(base+'/'+path)
      await p.locator(selector).first().click()
      if(path==='dat-bom')await p.getByRole('button',{name:'3D',exact:true,pressed:true}).waitFor()
      await p.waitForFunction(()=>[...document.querySelectorAll('canvas[data-engine]')].some(c=>c.width>80&&c.height>80))
      const canvas=p.locator('canvas[data-engine]').first()
      await canvas.scrollIntoViewIfNeeded()
      assert.ok(await canvas.evaluate(c=>c.width*c.height<=540000&&document.documentElement.scrollWidth<=innerWidth+1))
      if(path!=='dat-bom'){
        for(const [width,height] of [[844,390],[390,844]]){
          await p.setViewportSize({width,height})
          await p.waitForFunction(()=> {
            const c=document.querySelector('canvas[data-engine]')
            return c && c.width>80 && c.height>80 && c.width*c.height<=540000 &&
              Math.abs(c.width/c.height-c.clientWidth/c.clientHeight)<.03 &&
              document.documentElement.scrollWidth<=innerWidth+1
          })
        }
      }
      if(process.env.SCREENSHOT)await p.screenshot({path:process.env.TEMP+'/'+path+'10.jpg'})
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
