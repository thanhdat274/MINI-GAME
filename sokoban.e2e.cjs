const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const shots=process.env.SHOTS
const arrow={u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight'}
const letter={u:'w',d:'s',l:'a',r:'d'}
async function run(){
  const {server}=await import('./serve.mjs')
  const {levelsOf}=await import('./frontend/src/games/sokoban/rules.mjs')
  const {solutions}=await import('./frontend/src/games/sokoban/solutions.mjs')
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  const root='http://127.0.0.1:'+server.address().port
  const browser=await chromium.launch({channel:'chrome'})
  const errors=[]
  const open=async(width,height,scheme='light',touch=false,path='/day-thung-vao-kho')=>{
    const p=await (await browser.newContext({viewport:{width,height},colorScheme:scheme,hasTouch:touch,isMobile:touch})).newPage()
    p.setDefaultTimeout(9000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(root+path)
    return p
  }
  const shot=(p,name)=>shots&&p.screenshot({path:shots+'/sk-'+name+'.png'})
  const start=p=>p.getByRole('button',{name:'▶ Bắt đầu chơi'}).click()
  const steps=async(p,n)=>assert.equal(await p.locator('.sk-stats b').first().innerText(),String(n))
  const fits=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=screen.width),'không cuộn ngang')
  try{
    await Promise.all([
      (async()=>{ // Máy tính, một mình: từ kho vào, thắng màn 1, mở màn 2, lưu ván dở.
        const p=await open(1280,800,'light',false,'/')
        await p.locator('a[href="/day-thung-vao-kho"]').first().click()
        await p.locator('.game-entry').waitFor()
        assert.equal(await p.locator('.sk-game').count(),0)
        assert.ok(await p.getByRole('button',{name:'Màn 2, chưa mở'}).isDisabled())
        await shot(p,'entry')
        await start(p)
        assert.equal(await p.locator('.sk-game .entry-choices').count(),0)
        for(const c of solutions['easy-1'][0]) await p.keyboard.press(arrow[c])
        await p.locator('.sk-end').waitFor()
        await shot(p,'win')
        await p.getByRole('button',{name:'Màn tiếp →'}).click()
        await steps(p,0)
        const two=solutions['easy-2'][0]
        for(const c of two.slice(0,3)) await p.keyboard.press(letter[c])
        await steps(p,3)
        await p.keyboard.press('z'); await steps(p,2)
        await p.getByRole('button',{name:'⚙ Đổi chế độ'}).click()
        await p.locator('.cv-ask .primary').click()
        await p.getByRole('button',{name:/Chơi tiếp/}).waitFor()
        await shot(p,'resume')
        // Mở màn khác không làm mất ván dở.
        await p.getByRole('button',{name:/^Màn 1,/}).click(); await start(p); await steps(p,0)
        await p.getByRole('button',{name:'⚙ Đổi chế độ'}).click()
        await p.reload()
        await start(p); await steps(p,2)
        await p.getByRole('button',{name:'⟳ Chơi lại'}).click()
        await p.locator('.cv-ask .primary').click(); await steps(p,0)
        await p.locator('.how-open').click(); await p.locator('dialog[open]').getByText('Thùng có chủ').waitFor(); await shot(p,'guide')
      })(),
      (async()=>{ // Hai người, giao diện tối: thắng một màn, giữ hai phím cùng lúc.
        const p=await open(1280,800,'dark')
        await p.getByRole('button',{name:/^Hai người/}).click()
        await p.getByRole('button',{name:/^Khó/}).click()
        await start(p); await shot(p,'coop')
        for(const c of solutions['hard-1'][1]) await p.keyboard.press(c===c.toLowerCase()?letter[c]:arrow[c.toLowerCase()])
        await p.locator('.sk-end').waitFor()
        await steps(p,levelsOf('hard')[0].coop.par)
      })(),
      ...[[375,667],[667,375]].flatMap(([w,h])=>[false,true].map(async coop=>{ // Điện thoại dọc, ngang.
        const p=await open(w,h,coop?'dark':'light',true), tag=w+(coop?'-coop':'')
        await p.locator('.game-entry').waitFor(); await fits(p); await shot(p,'entry-'+tag)
        if(coop) await p.getByRole('button',{name:/^Hai người/}).click()
        await p.getByRole('button',{name:/^Khó/}).click()
        await start(p); await fits(p)
        await p.waitForTimeout(200); await shot(p,'play-'+tag)
        const view=await p.evaluate(()=>['.sk-board',...document.querySelectorAll('.sk-pad')].map(x=>(x.getBoundingClientRect?x:document.querySelector(x)).getBoundingClientRect()).map(r=>[r.top,r.bottom,r.left,r.right]))
        for(const [top,bottom,left,right] of view) assert.ok(top>=0&&bottom<=h&&left>=0&&right<=w,tag+' vừa màn hình '+JSON.stringify(view))
        const sizes=await p.locator('.sk-game button:visible').evaluateAll(all=>all.map(b=>b.getBoundingClientRect().height))
        assert.ok(Math.min(...sizes)>=43,tag+' nút '+Math.min(...sizes))
        for(const c of solutions['hard-1'][Number(coop)].slice(0,8)) await p.locator((c===c.toLowerCase()?'.sk-pad-0':'.sk-pad-1')+' .sk-'+c.toLowerCase()).click()
        await steps(p,8)
      }))
    ])
    assert.deepEqual(errors,[])
    console.log('Đẩy thùng: đạt')
  }finally{ await browser.close(); server.close() }
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
