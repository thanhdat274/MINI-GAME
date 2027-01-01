// Run after npm run build with Playwright available to Node. Uses only temporary profiles and an in-memory database.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {extra,themes,topics}=require('../frontend/src/games/guess/extra.mjs')
const {dictionary}=require('../frontend/src/games/words/rules.mjs')
const words=[...dictionary(require('node:fs').readFileSync('./frontend/src/games/words/words.txt','utf8')).words]
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const db=require('../backend/server').db
const errors=[]
const button=(p,s)=>p.locator('.guess button:visible').filter({hasText:s}).first()
const click=(p,s)=>button(p,s).tap()
// Chọn chế độ ở màn hình bắt đầu rồi mới vào chơi.
const enter=async(p,mode,label)=>{
  await p.locator('.game-entry .entry-choices button').filter({hasText:mode}).tap()
  await p.locator('.game-entry button.primary').filter({hasText:label}).tap()
}
const show=p=>enter(p,'Gameshow','Vào Gameshow')
const back=p=>click(p,'Chọn trò')
const see=(p,s)=>p.locator('.gs').getByText(s).first().waitFor()
async function fit(p){
  for(const [width,height] of [[812,375],[375,812]]){
    await p.setViewportSize({width,height})
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width)
  }
}
async function answer(p,v){
  const field=p.locator('.gs form input')
  await field.fill(v)
  await field.press('Enter')
}
const profile=p=>p.evaluate(()=>JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.includes('show-v1'))]))
async function solo(p){
  await fit(p)
  await p.locator('.gs summary').click()
  await click(p,'Nhận 5 xu')
  assert.equal((await profile(p)).coins,5)
  await click(p,'Túi đồ')
  assert.ok(await button(p,'Mua').isDisabled())
  await p.evaluate(()=>{
    const key=Object.keys(localStorage).find(k=>k.includes('show-v1'))
    localStorage[key]=JSON.stringify({...JSON.parse(localStorage[key]),coins:500})
  })
  await p.reload()
  await show(p)
  await see(p,/Ngày 1.*Đã nhận/)
  await click(p,'Túi đồ')
  await fit(p)
  for(const b of await p.locator('.gs button').filter({hasText:'Mua'}).all())await b.click()
  for(const item of ['🦊','Vàng','💎','Thánh Đoán'])await click(p,item)
  assert.equal((await profile(p)).coins,290)
  await back(p)
  await click(p,'Đảo chữ')
  await fit(p)
  const clue=()=>p.locator('.gs article>p').first().innerText()
  const first=await clue()
  await click(p,'Đổi câu')
  assert.notEqual(first,await clue())
  await click(p,'Đóng băng')
  const time=async()=> (await p.locator('.gs h2').innerText()).split(' ').at(-1)
  const frozen=await time()
  await p.waitForTimeout(2200)
  assert.equal(await time(),frozen)
  await click(p,'Mở chữ')
  await click(p,'Bật khiên')
  await answer(p,'zzzz')
  await see(p,'❤️❤️❤️')
  await click(p,'×2')
  await see(p,'200 điểm')
  const hint=await clue()
  await answer(p,extra.scramble.find(c=>c[1]===hint)[0])
  await see(p,'Tuyệt lắm')
  assert.equal((await profile(p)).xp,200)
  assert.equal(await p.locator('.gs-rain i').first().innerText(),'💎')
  await back(p)
  await click(p,'Mảnh ghép bí ẩn')
  await fit(p)
  for(let i=0;i<16;i++)await p.locator('.gs-puzzle button').nth(i).click()
  await see(p,'20 điểm')
  const icon=await p.locator('.gs-puzzle span').innerText()
  await answer(p,extra.puzzle.find(c=>c[1]===icon)[0])
  await see(p,'Tuyệt lắm')
  await back(p)
  await click(p,'Chủ đề Việt')
  await click(p,themes[0])
  for(let i=0;i<3;i++)await answer(p,'zzz')
  await click(p,'Hồi sinh')
  await see(p,'❤️')
  await answer(p,'zzz')
  await see(p,'Suýt nữa')
  for(const id of ['freeze','hints','shields','revive','skip','double'])assert.equal((await profile(p))[id],0,id)
  console.log('PASS shop, six items, check-in, cosmetics, scramble, puzzle')
  await back(p)
  for(const theme of themes){
    await click(p,'Chủ đề Việt')
    await click(p,theme)
    const seen=new Set()
    for(let n=0;n<4;n++){
      if(n)await click(p,'Chơi tiếp')
      const text=await p.locator('.gs article .gs-line').first().innerText()
      const word=topics[theme].find(c=>c[1]===text)[0].split('/')[0]
      seen.add(word)
      await answer(p,word)
      await see(p,'Tuyệt lắm')
    }
    assert.equal(seen.size,4)
    await back(p)
  }
  assert.equal((await profile(p)).solved,34)
  await p.locator('.gs summary').click()
  await see(p,'10/10')
  await see(p,'5/5')
  console.log('PASS all 32 topic cards, missions and combo')
  await p.evaluate(()=>{
    window.tones=[]
    const start=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...args){window.tones.push(this.type);return start.apply(this,args)}
  })
  await click(p,'Nghe âm thanh')
  await fit(p)
  for(let i=0;i<7;i++){
    if(i)await click(p,'Chơi tiếp')
    await p.evaluate(()=>window.tones=[])
    await click(p,'🔊 Nghe')
    const tones=await p.evaluate(()=>window.tones)
    const id=tones.includes('sawtooth')?'horn':tones.includes('triangle')?'cat':({2:'drop',4:'siren',5:'clock',6:'bird'})[tones.length]
    let word=extra.listen.find(c=>c[1]===id)[0].split('/')[0]
    if(id==='drop'&&(await p.locator('.gs-cat').innerText()).includes('6 + 3'))word='chuông cửa'
    await answer(p,word)
    await see(p,'Tuyệt lắm')
  }
  await p.reload()
  await show(p)
  await see(p,'Thánh Đoán')
  assert.equal((await profile(p)).solved,41)
  await click(p,'Túi đồ')
  await p.locator('.gs article summary').click()
  await see(p,/chuông cửa/)
  console.log('PASS all seven synthesized clues and persisted collection')
  await back(p)
  await click(p,'Đảo chữ')
  await p.locator('.gs .gs-hot').waitFor({timeout:32000})
  await see(p,'Suýt nữa')
  assert.equal((await profile(p)).combo,0)
  await p.locator('.mode-top:visible').tap()
  await enter(p,'Đua 90s','Bắt đầu chơi')
  for(let i=0;i<17;i++)await click(p,'Bỏ qua')
  await p.locator('.guess-blitz-bar .urgent').waitFor()
  await p.getByText(/Bạn đoán đúng/).first().waitFor({timeout:8000})
  console.log('PASS real scramble countdown, loss, combo reset, blitz warning and end')
}

async function main(){
  const {server}=await import('../serve.mjs')
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
  async function page(i){
    const p=await browser.newPage({hasTouch:true,reducedMotion:i===9?'reduce':'no-preference',viewport:{width:375,height:812}})
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(6000)
    await p.addInitScript(n=>localStorage.setItem('cvGuest','Tester'+n),i)
    await p.goto('http://127.0.0.1:'+server.address().port+'/doan-tu')
    await show(p)
    return p
  }
  try{
    if(process.argv[2]!=='online')await solo(await page(9))
    if(process.argv[2]!=='solo')await online(page)
    assert.deepEqual(errors,[])
  }catch(e){
    console.error(e,errors)
    for(const c of browser.contexts().slice(0,2))console.error((await c.pages()[0]?.locator('body').innerText())?.slice(-650))
    process.exitCode=1
  }finally{await browser.close();server.close()}
}
main()

async function online(page){
  const players=await Promise.all(Array.from({length:8},(_,i)=>page(i)))
  const [a,b,c]=players
  await Promise.all(players.map(p=>click(p,'Phòng online')))
  let code,group
  const room=()=>JSON.parse(db.prepare('select data from wordshow where code=?').get(code).data)
  function fastForward(ms){
    const r=room()
    r.until=Date.now()+ms
    db.prepare('update wordshow set data=? where code=?').run(JSON.stringify(r),code)
  }
  async function create(name,n){
    group=players.slice(0,n)
    await a.locator('.gs-line').filter({hasText:name}).getByRole('button').click()
    await see(a,/Mã phòng ·/)
    code=(await a.locator('.gs article').innerText()).match(/\d{8}/)[0]
    for(const p of group.slice(1)){
      await p.getByPlaceholder('Mã phòng 8 số').fill(code)
      await click(p,'Vào phòng')
      await see(p,/Mã phòng ·/)
    }
    await see(a,'Tester'+(n-1))
    await click(a,'Bắt đầu')
    await a.locator('.gs article h2').waitFor()
    await see(a,'😂')
    await fit(a)
  }
  async function leave(){
    // Có người rời là nút Phục thù của người khác biến mất, nên chờ tất cả thấy nút rồi mới rời.
    await Promise.all(group.map(p=>see(p,'Phục thù')))
    await Promise.all(group.map(async p=>{
      await p.locator('.mode-top:visible').tap()
      await see(p,'Vào phòng')
    }))
  }
  await create('Bom chữ',8)
  await click(b,'😂')
  await a.locator('.gs-reaction').waitFor()
  await b.context().setOffline(true)
  await see(b,/Không kết nối/)
  await b.context().setOffline(false)
  await b.locator('.gs [role=alert]').filter({hasText:/Không kết nối/}).waitFor({state:'hidden'})
  const candidates=words.filter(w=>w.split(' ').includes(room().prompt))
  for(const [i,p] of players.entries()){
    if(i===1){
      await answer(p,candidates[0])
      await see(p,'Từ này đã dùng')
    }
    await answer(p,candidates[i])
    await players[(i+1)%8].getByPlaceholder('Nhập đáp án').waitFor()
  }
  assert.deepEqual(room().passes,Array(8).fill(1))
  await a.reload()
  await show(a)
  await click(a,'Phòng online')
  assert.equal(await a.getByPlaceholder('Mã phòng 8 số').inputValue(),code)
  await click(a,'Vào phòng')
  await a.getByPlaceholder('Nhập đáp án').waitFor()
  fastForward(4000)
  await a.locator('.gs-bomb.burning').waitFor()
  fastForward(-1200000)
  await Promise.all(players.map(p=>see(p,'Phục thù')))
  assert.equal(room().winners.length,1)
  await Promise.all(players.map(p=>click(p,'Phục thù')))
  await a.getByPlaceholder('Nhập đáp án').waitFor()
  assert.equal(room().match,2)
  fastForward(-1200000)
  await leave()
  for(const label of ['Tuần này','Tháng này','Tất cả']){
    const response=a.waitForResponse(res=>res.url().endsWith('/wordshow/rank'))
    await click(a,label)
    assert.equal((await (await response).json()).rows[0].wins,2)
  }
  console.log('PASS eight players, passes, duplicate, reconnect, reload, warning, elimination, rematch, three rankings')

  for(const mode of ['Vẽ và đoán','Từ cấm']){
    await create(mode,2)
    for(const [artist,guesser] of [[a,b],[b,a]]){
      await see(artist,'Từ của bạn')
      const word=room().list[0][0]
      if(mode==='Vẽ và đoán'){
        const canvas=artist.locator('.gs-sketch')
        await canvas.scrollIntoViewIfNeeded()
        async function stroke(){
          const {x,y}=await canvas.boundingBox()
          await artist.mouse.move(x+20,y+20)
          await artist.mouse.down()
          await artist.mouse.move(x+110,y+110,{steps:12})
          await artist.mouse.up()
        }
        await stroke()
        await click(artist,'Hoàn tác')
        assert.ok(await button(artist,'Gửi hình').isDisabled())
        await stroke()
        await click(artist,'Xóa')
        await stroke()
        await click(artist,'Gửi hình')
        await guesser.locator('.gs-sketch path[d*="L"]').waitFor()
      }else{
        await answer(artist,room().list[0][1])
        await see(artist,'Mô tả có từ cấm')
        // “thuộc” chứa “ổ” sau khi bỏ dấu. Chọn gợi ý hợp lệ cho từng bộ từ cấm.
        const {fold}=require('../frontend/src/games/guess/show.mjs')
        const hint=['rất quen thuộc','rất dễ nhận ra','hãy nghĩ kỹ'].find(s=>room().list[0].every(w=>!fold(s).includes(fold(w))))
        assert.ok(hint)
        const clue=hint+' '+room().round
        await answer(artist,clue)
        await see(guesser,clue)
        await guesser.getByPlaceholder('Nhập đáp án').waitFor()
      }
      await answer(guesser,word)
    }
    await leave()
    assert.deepEqual(room().points,[1,1])
    console.log('PASS',mode)
  }
  await create('Cướp đáp án',2)
  await answer(a,'zzz')
  await see(b,'Cướp điểm!')
  await answer(b,room().list[0][0])
  for(let n=2;n<=6;n++){
    const p=n%2===0?b:a
    await see(p,'Câu '+n+' ·')
    await answer(p,room().list[0][0])
  }
  await leave()
  assert.deepEqual(room().points,[2,4])
  console.log('PASS steal')
  await create('Gián điệp',3)
  for(const p of group)await answer(p,'rất quen thuộc')
  await Promise.all(group.map((p,i)=>click(p,'Chọn Tester'+(i?0:1))))
  await leave()
  assert.deepEqual(room().points,[2,1,0])
  console.log('PASS spy')
  await create('Đua đoán từ',2)
  for(let n=1;n<=3;n++){
    await see(a,'Câu '+n+' ·')
    await answer(a,room().list[0][0])
  }
  await leave()
  await create('Tâm đầu ý hợp',2)
  for(let n=1;n<=10;n++){
    await Promise.all(group.map(async p=>{
      await see(p,'Câu '+n+'/10')
      await answer(p,'phở')
    }))
  }
  await leave()
  assert.match(room().note,/^100% ăn ý · .*đã rời phòng/) // Người rời được báo cho người ở lại.
  console.log('PASS duel, pair')
}
