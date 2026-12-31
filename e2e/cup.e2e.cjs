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
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(15000)
    const rival=await browser.newPage()
    const watch=await browser.newPage()
    watch.setDefaultTimeout(15000)
    await p.goto(base+'/dau-truong')
    await p.getByPlaceholder('Tên bang',{exact:true}).fill('Sao sáng')
    await p.getByText('Lập bang',{exact:true}).click()
    const guild=(await p.getByText(/Mã bang ·/).innerText()).match(/[0-9]{8}/)[0]
    await p.getByPlaceholder('Tên bang mới').fill('Sao mai')
    await p.getByText('Đổi tên',{exact:true}).click()
    await p.locator('.club-line').filter({hasText:'Sao mai'}).waitFor()
    const joined=await rival.request.post(base+'/api/arena/enlist',{data:{type:'guest',name:'Đối thủ',code:guild}})
    assert.equal(joined.status(),200)
    await p.getByText('Cập nhật',{exact:true}).click()
    await p.getByText('Trao quyền',{exact:true}).waitFor()
    if(process.env.SCREENSHOT) await p.screenshot({fullPage:true,path:process.env.TEMP+'/choivuiQA11101.jpg'})
    await p.getByText('Trao quyền',{exact:true}).click()
    await p.locator('.cv-ask .primary').click()
    await p.getByText('Trao quyền',{exact:true}).waitFor({state:'hidden'})
    for(const [index,title] of ['Cờ vua','Cờ tướng','UNO'].entries()){
      await p.goto(base+'/dau-truong')
      await p.getByRole('button',{name:title,exact:true}).click()
      await p.getByText('Tạo giải',{exact:true}).click()
      const code=(await p.getByText(/Mã giải ·/).innerText()).match(/[0-9]{8}/)[0]
      async function api(action,body={}){
        const res=await rival.request.post(base+'/api/arena/'+action,{data:{type:'guest',name:'Đối thủ',code,...body}})
        assert.equal(res.status(),200)
        return res.json()
      }
      await api('join')
      await p.getByText('Bắt đầu giải').click()
      const board=index===2?'.cup-pile':'.cup-squares'
      await p.locator(board).waitFor()
      await watch.goto(base+'/dau-truong')
      await watch.getByPlaceholder('Mã giải 8 số').fill(code)
      await watch.getByText('Vào xem',{exact:true}).click()
      await watch.locator(board).waitFor()
      assert.equal(await watch.locator('.cup-hand,.cup-squares button:enabled').count(),0)
      for(const width of [320,390,768,1366]){
        await p.setViewportSize({width,height:844})
        await p.emulateMedia({colorScheme:width===390?'dark':'light'})
        if(process.env.SCREENSHOT&&[390,1366].includes(width))
          await p.screenshot({path:process.env.TEMP+'/choivuiQA'+(11000+index*2000+width)+'.jpg'})
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),title+width)
      }
      const play=async(a,b)=>{
        const squares=p.locator('.cup-squares button')
        await squares.nth(a).click()
        await squares.nth(b).click()
        await p.locator('.arrived').waitFor()
      }
      if(index===0){
        await play(53,45)
        await api('move',{table:0,ply:1,from:12,to:28})
        await p.getByText(/Nước 2 ·/).waitFor()
        await play(54,38)
        await p.getByText(/Nước 3 ·/).waitFor()
        await api('move',{table:0,ply:3,from:3,to:39})
        await watch.getByText('Xem lại',{exact:true}).click()
        await watch.getByText('Dừng',{exact:true}).waitFor()
      }else if(index===1){
        await play(54,45)
        await watch.getByText(/Nước 1 ·/).waitFor()
      }else{
        await p.locator('.cup-hand').waitFor()
        assert.ok(await p.locator('.cup-pick').count()>=7)
      }
    }
    assert.deepEqual(errors,[])
    console.log('Chess, xiangqi, UNO, spectators, replay and responsive layouts passed')
  } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
