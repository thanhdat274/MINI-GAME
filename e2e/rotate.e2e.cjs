const {chromium}=require('playwright')
const assert=require('node:assert/strict')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
delete process.env.ALERT_WEBHOOK
async function run(){
  const {server}=await import('../serve.mjs')
  await new Promise(done=>server.listen(0,'127.0.0.1',done))
  const browser=await chromium.launch({...require('./browser-options.cjs')})
  try{
    const base='http://127.0.0.1:'+server.address().port
    const open=()=>browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'})
    const errors=[],p=await open()
    p.setDefaultTimeout(6500)
    await p.goto(base)
    await p.locator('.gameCard a').first().waitFor()
    const paths=[...new Set(await p.locator('.gameCard a').evaluateAll(a=>a.map(x=>x.pathname)))]
    assert.ok(paths.length>=22)
    paths.push('/ca-ngua-2d','/co-vua-2d','/noi-tu-viet','/ca-ngua-3d','/co-vua-3d')
    const sizes=[[320,568],[568,320],[812,375],[390,844]]
    async function check(p,path,i,phase){
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height})
        await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
        await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done())))
        if(phase==='play')await p.waitForTimeout(300) // chờ bàn chơi đo lại khung sau khi xoay
        const data=await p.evaluate(()=>{
          const main=document.querySelector('main')
          const board=document.querySelector('.bomb-stage,.ga-stage,.ac-view,.snake-arena-shell,.ps-dock,.tc-view-wrap,.caro-board,.ship-placing .ship-area,.ludo-board-2d,.ludo-board-3d,.chess-board,.chess-scene,.xq-frame,.link-board,.xpScroll,.star-board,.memory #board,.sudoku-board-wrap,.rebus-picture,.guess-round,.word-feed,.tug-arena,.mb-canvas,.oaq-board')
          const rect=board?.getBoundingClientRect()
          const tray=board?.matches('.tc-view-wrap') && document.querySelector('.tc-act')
          const blocked=tray && getComputedStyle(tray).position==='sticky' && rect.bottom>tray.getBoundingClientRect().top+1
          const outside=rect && (blocked || rect.top < -3 || rect.bottom > innerHeight+3 || rect.left < -1 || rect.right > innerWidth+1 || rect.width<100 || rect.height<56)
          return {overflow:document.documentElement.scrollWidth-innerWidth,main:main?.className,
            board:board?.className||board?.id, outside:outside?rect.toJSON():null}
        })
        if(data.overflow>1||!data.main||phase==='play'&&data.outside)errors.push([path,phase,width,data])
        if(process.env.SCREENSHOT && (width===568||width===320)){
          await p.screenshot({path:process.env.TEMP+'/rotate-'+phase+i+'-'+width+'.jpg',quality:72})
        }
      }
    }
    p.setDefaultTimeout(15000)
    p.on('pageerror',e=>errors.push([p.url(),e.message]))
    for (const [i,path] of paths.entries()){
      console.log(i,path)
      await p.goto(base+path)
      const cup=path==='/dai-hoi-tro-choi'
      const start=p.locator(cup?'main.cupSetup > button.primary':'.game-entry .entry-info > button.primary')
      await start.waitFor()
      await check(p,path,i,'setup')
      await start.tap()
      if(cup){
        await p.locator('.cupGame .cupSetup button.primary').tap()
        await p.locator('.cupGame .cupSetup').waitFor({state:'detached'})
      }
      await p.locator('.game-entry').waitFor({state:'detached'})
      await p.locator('main').first().waitFor()
      if(path==='/co-ty-phu')await p.locator('.tc-canvas canvas,.tc-map').first().waitFor({timeout:20000})
      if(['/ca-ngua-3d','/co-vua-3d'].includes(path))await p.locator('.ludo-board-3d canvas,.chess-scene canvas').first().waitFor({timeout:15000})
      await check(p,path,i,'play')
    }
    console.log(paths.length,'routes checked')
    assert.deepEqual(errors,[])
  }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
