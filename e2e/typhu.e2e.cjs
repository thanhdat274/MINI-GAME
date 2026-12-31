const assert = require('node:assert/strict')
const pick=require('./pick.cjs')
const {chromium} = require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const shots=process.env.SHOTS

;(async()=>{
  const {server}=await import('../serve.mjs')
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base=process.env.TYPHU_TEST_URL||'http://127.0.0.1:'+server.address().port
  const url=base+'/co-ty-phu',errors=[]
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'})
  async function open(width,height=850,colorScheme='light',view='flat'){
    const context=await browser.newContext({viewport:{width,height},colorScheme})
    if(view==='flat')await context.addInitScript(()=>localStorage.setItem('typhu:view','flat'))
    // Trình duyệt không có WebGL.
    if(view==='broken')await context.addInitScript(()=>{localStorage.setItem('cv-quality','full');HTMLCanvasElement.prototype.getContext=()=>null})
    if(view==='tilt')await context.addInitScript(()=>localStorage.setItem('cv-quality','full'))
    const page=await context.newPage()
    page.setDefaultTimeout(20000)
    page.on('pageerror',e=>errors.push(e.message))
    return page
  }
  const shot=(page,name)=>shots&&page.screenshot({path:shots+'/'+name+'.png'})
  const fits=async page=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
  const act='.tc-act fieldset button:enabled'
  // Bấm nút chính của người đang được đi, cho đến khi đạt điều kiện.
  async function until(pages,done,limit=45000){
    const end=Date.now()+limit
    while(Date.now()<end){
      if(await done())return true
      for(const page of pages){
        const button=page.locator(act).first()
        if(await button.count())await button.click({timeout:800}).catch(()=>{})
      }
      await pages[0].waitForTimeout(150)
    }
    return false
  }

  async function online(){
    const pages=await Promise.all([1280,375,390].map(w=>open(w)))
    const [host,guest]=pages
    await host.goto(url)
    await host.locator('.game-entry').waitFor()
    await host.getByRole('button',{name:'Online',exact:true}).click()
    await host.locator('.game-entry .primary').click()
    await host.getByText('Tạo phòng riêng').click()
    const code=await host.locator('.ship-invite strong').first().innerText()
    assert.match(code,/^\d{6}$/)
    const link=host.url()
    assert.ok(link.startsWith(url+'?phong='+code+'&id='))
    await Promise.all(pages.slice(1).map(p=>p.goto(link)))
    await host.getByText('3/4',{exact:true}).waitFor()
    await host.getByText('+ Thêm máy').click()
    await host.getByText('4/4',{exact:true}).waitFor()
    await shot(host,'sanh')
    await host.getByText('Bắt đầu ván').click()
    await Promise.all(pages.map(p=>p.locator('.tc-map').waitFor()))
    await host.getByRole('button',{name:'Tạm rời',exact:true}).click()
    await host.locator('.cv-ask .primary').click()
    await host.locator('.game-entry').waitFor()
    await host.getByText(/Quay lại phòng/).click()
    await host.locator('.tc-map').waitFor()
    assert.equal(host.url(),link)
    await guest.context().setOffline(true)
    await guest.getByText(/Đang tự kết nối lại/).waitFor()
    await guest.context().setOffline(false)
    await guest.getByText(/Đang tự kết nối lại/).waitFor({state:'hidden'})
    await guest.reload()
    await guest.locator('.tc-map').waitFor()
    assert.equal(await guest.locator('.tc-player').count(),4)
    assert.equal(await guest.locator('.tc-cell').count(),40)
    await fits(guest)
    // Đi đến khi có người (không phải máy) sở hữu đất.
    let seller
    assert.ok(await until(pages,async()=>{
      for(const page of pages)if(await page.locator('.tc-lots>button').count()){seller=page;return true}
    }),'Có người mua được đất')
    const order=await seller.locator('.tc-player b').allInnerTexts(),mine=order.findIndex(a=>a.includes('(bạn)'))
    const buyer=pages.find(p=>p!==seller),names=await buyer.locator('.tc-player b').allInnerTexts()
    const peer=names.findIndex(a=>a.includes('(bạn)'))
    assert.notEqual(mine,peer)
    await seller.locator('.tc-tabs button').nth(1).click()
    await seller.getByText('+ Tạo đề nghị').click()
    await pick(seller,'.tc-trade .gs-btn',String(peer+1)+'. ')
    await seller.locator('.tc-assets button').first().click()
    await seller.getByLabel('Xu bạn nhận').fill('20')
    await seller.getByText('Gửi đề nghị',{exact:true}).click()
    // Đề nghị tới thì tab Thương lượng tự mở.
    const yes=buyer.locator('.tc-trade').getByText('Đồng ý',{exact:true})
    await yes.waitFor()
    assert.ok(await until(pages,async()=>{
      if(!await yes.count())return true
      await yes.click({timeout:500}).catch(()=>{})
      return !await yes.count()
    },30000),'Chốt được đề nghị')
    await buyer.locator('.tc-tabs button').nth(2).click()
    await buyer.locator('.tc-log').getByText(/Đổi .*20 xu/).first().waitFor()
    await shot(guest,'online-375')
    for(const page of pages){
      await page.getByRole('button',{name:'Tạm rời',exact:true}).click()
      await page.locator('.cv-ask .primary').click()
      await page.locator('.game-entry').waitFor()
    }
    await guest.goto(link)
    await guest.locator('.tc [role=alert]').filter({hasText:/hết hạn/}).waitFor()
    console.log('OK: online 3 người và 1 máy, link mời, tạm rời, mất mạng, tải lại, thương lượng')
  }

  async function offline(width,scheme,count){
    const page=await open(width,width<700?812:850,scheme),name=width+'-'+scheme
    await page.goto(url)
    await pick(page,'.tc-count:has-text("Số người") .gs-btn',new RegExp('^'+count+' '))
    await shot(page,'batdau-'+name)
    await page.locator('.game-entry .primary').click()
    await page.locator('.tc-map').waitFor()
    assert.equal(await page.locator('.tc-cell').count(),count<=4?40:[52,56,60,64,72,80][count-5])
    assert.equal(await page.locator('.game-entry').count(),0)
    await fits(page)
    let bought=0
    await until([page],async()=>(bought=await page.locator('.tc-cell.owned').count())>=3,40000)
    assert.ok(bought>=3,'Máy và người mua được đất')
    assert.equal(await page.locator('.tc-die').count(),2)
    await fits(page)
    await shot(page,'ban-'+name)
    await page.getByRole('button',{name:/Phóng to|Thu nhỏ/}).click()
    await page.waitForTimeout(400)
    await fits(page)
    await shot(page,'goc-'+name)
    // Điện thoại dọc xem lô đất bằng bảng trượt, cột bên không có.
    if(await page.locator('.tc-deed').isVisible())await page.locator('.tc-deed').scrollIntoViewIfNeeded()
    await shot(page,'duoi-'+name)
    const owned=await page.locator('.tc-cell.owned').count()
    await page.getByRole('button',{name:/Đổi chế độ/}).click()
    await page.locator('.cv-ask .primary').click()
    await page.getByText('▶ Chơi tiếp').click()
    assert.ok(await page.locator('.tc-cell.owned').count()>=owned)
    console.log('OK: đấu máy '+count+' người, '+name+', lưu và chơi tiếp')
  }

  // Bàn nổi khối: chọn ô bằng cách chạm, chơi được, đổi góc nhìn, phóng to.
  async function solid(width,count){
    const page=await open(width,850,width<700?'dark':'light','tilt')
    await page.goto(url)
    await pick(page,'.tc-count:has-text("Số người") .gs-btn',new RegExp('^'+count+' '))
    await page.locator('.game-entry .primary').click()
    const canvas=page.locator('.tc-canvas canvas')
    await canvas.waitFor()
    const cash=()=>page.locator('.tc-player strong').allInnerTexts()
    const before=(await cash()).join()
    assert.ok(await until([page],async()=>(await cash()).join()!==before&&await page.locator('.tc-lots>button').count()>0,40000),'Chơi được trên bàn nổi khối')
    await shot(page,'khoi-'+width)
    const out=page.getByRole('button',{name:/Thu nhỏ/})
    if(await out.count())await out.click()
    await page.getByRole('button',{name:'2D',exact:true}).click()
    await page.waitForTimeout(1500)
    await canvas.scrollIntoViewIfNeeded()
    // Nhìn thẳng thì bàn vuông nằm giữa khung: góc trên trái là Bãi đỗ xe.
    const b=await canvas.boundingBox(),half=Math.min(b.width*.97,b.height*.96)/2*.88
    const point={x:b.width/2-half,y:b.height/2-half}
    if(width<900){await canvas.click({position:point});await page.locator('.tc-sheet').getByText('Bãi đỗ xe').first().waitFor();await page.keyboard.press('Escape')}
    else{await canvas.click({position:point});await page.locator('.tc-deed').getByText('Bãi đỗ xe').first().waitFor()}
    await fits(page)
    await shot(page,'khoi-tren-'+width)
    if(width<900)await page.locator('.tc-sheet').waitFor({state:'hidden'})
    await page.getByRole('button',{name:'2.5D',exact:true}).click()
    await page.getByRole('button',{name:/Phóng to/}).click()
    await page.waitForTimeout(1200)
    await shot(page,'khoi-gan-'+width)
    await page.getByRole('button',{name:'Nhẹ',exact:true}).click()
    await page.locator('.tc-map').waitFor()
    assert.equal(await page.locator('.tc-canvas').count(),0)
    await page.getByRole('button',{name:'2.5D',exact:true}).click()
    await canvas.waitFor()
    await page.reload()
    await page.getByText('▶ Chơi tiếp').click()
    await canvas.waitFor()
    console.log('OK: bàn nổi khối '+count+' người, '+width)
  }

  async function broken(){
    const page=await open(1280,850,'light','broken')
    await page.goto(url)
    await page.locator('.game-entry .primary').click()
    await page.locator('.tc-map').waitFor()
    console.log('OK: không có WebGL thì dùng bàn phẳng')
  }

  async function shared(){
    const page=await open(768)
    await page.goto(url)
    await page.getByRole('button',{name:'Cùng máy',exact:true}).click()
    await pick(page,'.tc-count:has-text("Số người") .gs-btn',/^2 /)
    await page.locator('.game-entry .primary').click()
    await page.getByText('Lượt Người 1').waitFor()
    await page.keyboard.press('Space')
    // Bỏ mua thì chuyển sang đấu giá, từng người lần lượt trả giá.
    let auction=false
    const end=Date.now()+40000
    while(!auction&&Date.now()<end){
      const pass=page.getByText('Không mua, đấu giá'),first=page.locator(act).first()
      if(await pass.count()){await pass.click();auction=true}
      else if(await first.count())await first.click({timeout:800}).catch(()=>{})
      await page.waitForTimeout(100)
    }
    assert.ok(auction)
    await page.locator('.tc-act strong').filter({hasText:'Đấu giá'}).waitFor()
    const before=await page.locator('.tc-cell.owned').count()
    await page.getByText('Trả 10',{exact:true}).click()
    await page.getByText('Trả 20',{exact:true}).click()
    await shot(page,'daugia')
    await page.getByText('Bỏ qua',{exact:true}).click()
    await page.locator('.tc-act strong').filter({hasText:/^Lượt/}).waitFor()
    assert.equal(await page.locator('.tc-cell.owned').count(),before+1)
    await page.getByRole('button',{name:/Đổi chế độ/}).click()
    await page.locator('.cv-ask .primary').click()
    await page.getByRole('button',{name:'Ván mới',exact:true}).click()
    await page.getByRole('button',{name:/^Nhanh/}).click()
    await page.locator('.game-entry .primary').click()
    await page.getByText('Cờ tỷ phú · Nhanh').waitFor()
    await page.getByRole('button',{name:'Cách chơi'}).first().click()
    console.log('OK: cùng máy, phím cách, đấu giá, bàn Nhanh, Cách chơi')
  }
  try{
    const runs=await Promise.allSettled([online(),shared(),offline(1280,'light',4),offline(375,'dark',10),solid(1280,4),solid(375,10),broken()])
    const failed=runs.filter(r=>r.status==='rejected')
    for(const r of failed)console.error(r.reason)
    assert.deepEqual(errors,[])
    assert.equal(failed.length,0)
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
