const assert = require('node:assert/strict')
const {chromium} = require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL

;(async()=>{
  const {server}=await import('../serve.mjs')
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base='http://127.0.0.1:'+server.address().port
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'})
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    p.setDefaultTimeout(6000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    const home=async()=>{
      await p.goto(base)
      await p.locator('.launch-actions').waitFor()
    }
    await home()
    assert.equal(await p.locator('.recent-games,.return-games').count(),0)
    await p.getByText('▶ Chơi nhanh').tap()
    await p.locator('.caro-board,.star-board,.xpGrid,.link-grid').first().waitFor()
    const games=[
      ['2048','.star-board',async()=>{
        for(const dir of ['Left','Down','Right','Up']) await p.keyboard.press('Arrow'+dir)
      }],
      ['do-min','.xpGrid',()=>p.locator('.xpGrid button').first().tap()],
      ['noi-hinh','.link-grid',()=>p.locator('.link-grid button').first().tap()],
      ['co-caro','.caro-board',async()=>{
        await p.locator('.piece').nth(112).tap()
        if(await p.locator('.piece.aim').count()) await p.locator('.piece.aim').tap()
        await p.locator('.piece.O').first().waitFor()
      }],
      ['sudoku','.sudoku-board-wrap',()=>p.getByRole('button',{name:/Bắt đầu chơi/}).tap()],
      ['ca-ngua','.ludo-turn-badge',()=>p.getByRole('button',{name:/Bắt đầu chơi/}).tap()],
      ['co-tuong','.xq-grid',async()=>{
        await p.getByRole('button',{name:'Cùng máy',exact:true}).tap()
        await p.getByRole('button',{name:/Bắt đầu chơi/}).tap()
        await p.locator('.xq-grid .mine').first().tap()
        await p.locator('.xq-grid .open').first().tap()
      }],
      ['co-vua','.chess-board',async()=>{
        await p.getByRole('button',{name:/^Cùng máy/}).tap()
        await p.getByRole('button',{name:/Bắt đầu chơi/}).tap()
        for (const sq of ['e2','e4']) await p.locator('.chess-board [aria-label^="'+sq+'"]').tap()
      }]
    ]
    for(const [i,[path,selector,start]] of games.entries()){
      await p.goto(base+'/'+path+(i<4?'?nhanh':''))
      if(i<4) await p.locator(selector).first().waitFor()
      await start()
      const board=p.locator(selector).first()
      await board.waitFor()
      const before=await board.innerText()
      await p.getByRole('link',{name:'Về kho trò chơi'}).click()
      const resume=p.locator('.return-games a[href="/'+path+'?tiep"]')
      await resume.waitFor()
      await resume.click()
      await board.waitFor()
      assert.equal(await board.innerText(),before,path)
      console.log(path,'resumed')
    }
    await home()
    assert.equal(await p.locator('.recent-games a').count(),6)
    assert.equal(await p.locator('.return-games a').count(),games.length)
    for(const [width,height] of [[320,568],[360,800],[390,844],[430,932],[768,1024],[844,390],[1024,768],[1366,768]]){
      await p.setViewportSize({width,height})
      await p.emulateMedia({colorScheme:width%3?'dark':'light'})
      if(width>=900) assert.ok(await p.locator('.recent-games .play-strip').evaluate(el=>el.scrollWidth<=el.clientWidth),String(width))
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width))
    }
    await p.getByText('Xóa danh sách').click()
    await home()
    assert.equal(await p.locator('.recent-games a').count(),0)
    assert.equal(await p.locator('.return-games a').count(),games.length)
    await p.getByText('Kho game ↓').click()
    await p.getByRole('searchbox',{name:'Tìm trò chơi',exact:true}).fill('co vua')
    await p.locator('.gameCard a[href="/co-vua"]').waitFor()
    assert.deepEqual(await p.locator('.gameCard a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['/co-vua'])
    assert.deepEqual(errors,[])
    console.log('Quick play, recent list, search and 8 viewports passed')
  } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
