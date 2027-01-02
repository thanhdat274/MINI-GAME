const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/biet-doi-go-bom'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(30000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  if(!i)await p.addInitScript(()=>localStorage.setItem('color-scheme','dark'))
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).first().click()
 await a.locator('.how-open').first().click()
 await a.locator('dialog[open]').first().waitFor()
 await a.keyboard.press('Escape')
 await click(a,/Bắt đầu chơi/)



 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'defuse-'+n+'.png')})
 const {labels,clue,arrows,solve}=await import('../frontend/src/games/defuse/rules.mjs')
 const answer=async p=>{
  const reply=p.locator('.df-message b')
  await reply.waitFor()
  const kind=labels.indexOf(await p.locator('.df-terminal .df-title span').innerText())
  const hint=await reply.textContent()
  const rule=Array.from({length:kind===1?8:4},(_,i)=>i).find(i=>clue(kind,i)===hint)
  assert.notEqual(rule,undefined)
  const keys=p.locator('.df-keys button')
  const items=(await keys.allTextContents()).map(v=>kind<2?Number(v):v)
  const strip=kind>=2?(await p.locator('.df-strip').textContent()).split('　').slice(1):[]
  for(const i of solve({kind,items,strip,direction:arrows.indexOf(strip[0])},rule))await keys.nth(i).click()
  await click(p,/Xác nhận/)
 }
 const hint=async p=>{
  await p.locator('.df-book button:enabled').first().waitFor()
  const code=await p.locator('.df-signal').textContent()
  const index=(await p.locator('.df-book b').allTextContents()).indexOf(code)
  assert.ok(index>=0)
  await p.locator('.df-book button').nth(index).click()
 }
 await click(a,/Tạm dừng/)
 await a.locator('.df-end button').click()
 await click(a,/Phát tín hiệu/)
 await a.locator('.df-message b').waitFor()
 await shot(a,'mobile')
 await answer(a)
 await hint(a)
 await a.getByText('Khóa 3/5').waitFor()
 console.log('Both roles with bot OK')
 await a.reload()
 await click(a,/Online/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.df-game h2').first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.df-game h2').first().waitFor()
 await click(a,/Bắt đầu trận/)
 for(let i=0;i<5;i++){
  const op=pages[i%2],expert=pages[1-i%2]
  await op.getByText('Khóa '+(i+1)+'/5').waitFor()
  await click(op,/Phát tín hiệu/)
  if(i===0)await expert.reload()
  await hint(expert)
  if(i<2)await shot(b,'desktop'+i)
  if(i===2){await a.setViewportSize({width:740,height:375});await shot(a,'landscape')}
  await answer(op)
  if(i===2)await a.setViewportSize({width:375,height:740})
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 await Promise.all(pages.map(p=>p.getByText('Gỡ bom thành công!').waitFor()))
 await click(a,/Chơi lại/)
 await b.getByText('Khóa 1/5').waitFor()
 assert.deepEqual(errors,[])
 console.log('Online, rejoin, five locks and rematch OK')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
