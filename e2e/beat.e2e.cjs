const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/dai-chien-am-nhac'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(15000)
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

 await a.locator('.bt-field').waitFor()
 await click(a,/Tạm dừng/);await click(a,/Tiếp tục/)
 await a.waitForTimeout(4950)
 await a.getByRole('button',{name:'Làn D'}).tap()
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'beat-check.png')})
 console.log('solo',await a.locator('.bt-me').innerText())
 await a.reload()
 const pick=async name=>{const o=a.getByRole('button',{name}),next=a.getByLabel('Lựa chọn tiếp');for(let k=0;k<4&&!await o.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth});k++)await next.click();await o.click()}
 await click(a,/Online/)
 await pick(/Đường đua đêm/)
 await click(a,/Bắt đầu chơi/)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.bt-game h2').first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(b,/Bật nhạc trước trận/)
 await click(a,/Bắt đầu trận/)
 await b.locator('.bt-field').waitFor()
 await b.waitForTimeout(2850)
 await b.getByText(/Đường đua đêm/).first().waitFor()
 assert.ok((await b.locator('.bt-track').boundingBox()).width>500)
 await b.evaluate(()=>new Promise(resolve=>{
 const go=()=>{
 const n=[...document.querySelectorAll('.bt-field i')].find(el=>Math.abs(parseFloat(el.style.top)-84)<3)
 if(!n){requestAnimationFrame(go);return}
 n.parentElement.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));resolve()
 };go()
 }))
 await b.screenshot({path:require('path').join(require('os').tmpdir(),'beat-desktop.png')})
 assert.ok(Number(await b.locator('.bt-me b').innerText())>0)
 await b.waitForTimeout(1400)
 assert.ok(Number(await a.locator('.bt-layout aside b').first().innerText())>0)
 console.log('scores',await a.locator('aside').last().innerText(),await b.locator('.bt-me').innerText())
 await b.locator('.bt-result').waitFor({timeout:60000})
 await a.locator('.bt-result').waitFor()
 await click(a,/Chơi lại/)
 await b.locator('.bt-result').waitFor({state:'hidden'})
 assert.deepEqual(errors,[])
 console.log('online OK')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
